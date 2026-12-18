import { pool, query } from '../config/db.js';

async function recalcularValorOrcamento(client, ordemServicoId) {
  const res = await client.query(
    `UPDATE oltp.ordens_servico os
     SET valor_orcamento = COALESCE((
       SELECT SUM(i.quantidade * i.preco_unitario)
       FROM oltp.itens_os i
       WHERE i.ordem_servico_id = os.id
     ), 0.00)
     WHERE os.id = $1
     RETURNING valor_orcamento`,
    [ordemServicoId]
  );
  return res.rows[0]?.valor_orcamento ?? '0.00';
}

export const itemOsRepository = {
  async listarPorOs(ordemServicoId) {
    const res = await query(
      `SELECT
         i.id,
         i.ordem_servico_id,
         i.tipo,
         i.peca_id,
         i.servico_id,
         i.quantidade,
         i.preco_unitario,
         (i.quantidade * i.preco_unitario)::NUMERIC(10, 2) AS subtotal,
         i.criado_em,
         p.nome AS peca_nome,
         p.codigo AS peca_codigo,
         s.nome AS servico_nome
       FROM oltp.itens_os i
       LEFT JOIN oltp.pecas p ON i.peca_id = p.id
       LEFT JOIN oltp.servicos s ON i.servico_id = s.id
       WHERE i.ordem_servico_id = $1
       ORDER BY i.id ASC`,
      [ordemServicoId]
    );
    return res.rows;
  },

  async adicionarItem({ ordem_servico_id, tipo, peca_id, servico_id, quantidade }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verificar se a OS existe
      const osRes = await client.query(
        `SELECT id FROM oltp.ordens_servico WHERE id = $1`,
        [ordem_servico_id]
      );
      if (osRes.rowCount === 0) {
        const err = new Error(`Ordem de Serviço com ID ${ordem_servico_id} não encontrada.`);
        err.statusCode = 404;
        throw err;
      }

      let precoUnitario;

      if (tipo === 'PECA') {
        const pecaRes = await client.query(
          `SELECT id, nome, preco_venda, estoque FROM oltp.pecas WHERE id = $1 FOR UPDATE`,
          [peca_id]
        );
        if (pecaRes.rowCount === 0) {
          const err = new Error(`Peça com ID ${peca_id} não encontrada.`);
          err.statusCode = 404;
          throw err;
        }
        const peca = pecaRes.rows[0];
        if (peca.estoque < quantidade) {
          const err = new Error(`Estoque insuficiente para "${peca.nome}". Disponível: ${peca.estoque}, solicitado: ${quantidade}.`);
          err.statusCode = 400;
          throw err;
        }
        precoUnitario = peca.preco_venda;

        await client.query(
          `UPDATE oltp.pecas SET estoque = estoque - $1 WHERE id = $2`,
          [quantidade, peca_id]
        );
      } else {
        const srvRes = await client.query(
          `SELECT id, nome, preco FROM oltp.servicos WHERE id = $1`,
          [servico_id]
        );
        if (srvRes.rowCount === 0) {
          const err = new Error(`Serviço com ID ${servico_id} não encontrado.`);
          err.statusCode = 404;
          throw err;
        }
        precoUnitario = srvRes.rows[0].preco;
      }

      const itemRes = await client.query(
        `INSERT INTO oltp.itens_os (ordem_servico_id, tipo, peca_id, servico_id, quantidade, preco_unitario)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, ordem_servico_id, tipo, peca_id, servico_id, quantidade, preco_unitario,
                   (quantidade * preco_unitario)::NUMERIC(10, 2) AS subtotal, criado_em`,
        [ordem_servico_id, tipo, tipo === 'PECA' ? peca_id : null, tipo === 'SERVICO' ? servico_id : null, quantidade, precoUnitario]
      );

      const valorOrcamento = await recalcularValorOrcamento(client, ordem_servico_id);

      await client.query('COMMIT');
      return { item: itemRes.rows[0], valor_orcamento: valorOrcamento };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async atualizarItem(ordem_servico_id, item_id, { quantidade }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const itemRes = await client.query(
        `SELECT id, ordem_servico_id, tipo, peca_id, servico_id, quantidade, preco_unitario
         FROM oltp.itens_os
         WHERE id = $1 AND ordem_servico_id = $2 FOR UPDATE`,
        [item_id, ordem_servico_id]
      );
      if (itemRes.rowCount === 0) {
        const err = new Error(`Item #${item_id} não encontrado na OS #${ordem_servico_id}.`);
        err.statusCode = 404;
        throw err;
      }

      const itemAtual = itemRes.rows[0];
      const delta = quantidade - itemAtual.quantidade;

      if (itemAtual.tipo === 'PECA' && delta !== 0) {
        const pecaRes = await client.query(
          `SELECT id, nome, estoque FROM oltp.pecas WHERE id = $1 FOR UPDATE`,
          [itemAtual.peca_id]
        );
        const peca = pecaRes.rows[0];

        if (delta > 0 && peca.estoque < delta) {
          const err = new Error(`Estoque insuficiente para "${peca.nome}". Disponível adicional: ${peca.estoque}, necessário: ${delta}.`);
          err.statusCode = 400;
          throw err;
        }

        await client.query(
          `UPDATE oltp.pecas SET estoque = estoque - $1 WHERE id = $2`,
          [delta, itemAtual.peca_id]
        );
      }

      const updatedRes = await client.query(
        `UPDATE oltp.itens_os
         SET quantidade = $1
         WHERE id = $2
         RETURNING id, ordem_servico_id, tipo, peca_id, servico_id, quantidade, preco_unitario,
                   (quantidade * preco_unitario)::NUMERIC(10, 2) AS subtotal, criado_em`,
        [quantidade, item_id]
      );

      const valorOrcamento = await recalcularValorOrcamento(client, ordem_servico_id);

      await client.query('COMMIT');
      return { item: updatedRes.rows[0], valor_orcamento: valorOrcamento };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async removerItem(ordem_servico_id, item_id) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const itemRes = await client.query(
        `SELECT id, tipo, peca_id, quantidade
         FROM oltp.itens_os
         WHERE id = $1 AND ordem_servico_id = $2 FOR UPDATE`,
        [item_id, ordem_servico_id]
      );
      if (itemRes.rowCount === 0) {
        const err = new Error(`Item #${item_id} não encontrado na OS #${ordem_servico_id}.`);
        err.statusCode = 404;
        throw err;
      }

      const item = itemRes.rows[0];

      // Devolver ao estoque se for peça
      if (item.tipo === 'PECA' && item.peca_id) {
        await client.query(
          `UPDATE oltp.pecas SET estoque = estoque + $1 WHERE id = $2`,
          [item.quantidade, item.peca_id]
        );
      }

      await client.query(`DELETE FROM oltp.itens_os WHERE id = $1`, [item_id]);

      const valorOrcamento = await recalcularValorOrcamento(client, ordem_servico_id);

      await client.query('COMMIT');
      return { valor_orcamento: valorOrcamento };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
};
