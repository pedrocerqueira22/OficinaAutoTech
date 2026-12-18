import { query } from '../config/db.js';

export const ordemServicoRepository = {
  async listar(status = null) {
    let sql = `
      SELECT 
        os.id, os.veiculo_id, os.descricao, os.status, 
        os.valor_orcamento, os.data_entrada, os.data_finalizacao, os.criado_em,
        v.placa, v.marca, v.modelo, v.ano, v.cor,
        c.id as cliente_id, c.nome as cliente_nome, c.telefone as cliente_telefone
      FROM oltp.ordens_servico os
      JOIN oltp.veiculos v ON os.veiculo_id = v.id
      JOIN oltp.clientes c ON v.cliente_id = c.id
    `;
    const params = [];

    if (status) {
      sql += ` WHERE os.status = $1`;
      params.push(status);
    }

    sql += ` ORDER BY os.data_entrada DESC, os.id DESC`;

    const res = await query(sql, params);
    return res.rows;
  },

  async buscarPorId(id) {
    const res = await query(
      `SELECT 
        os.id, os.veiculo_id, os.descricao, os.status, 
        os.valor_orcamento, os.data_entrada, os.data_finalizacao, os.criado_em,
        v.placa, v.marca, v.modelo, v.ano, v.cor,
        c.id as cliente_id, c.nome as cliente_nome, c.telefone as cliente_telefone
       FROM oltp.ordens_servico os
       JOIN oltp.veiculos v ON os.veiculo_id = v.id
       JOIN oltp.clientes c ON v.cliente_id = c.id
       WHERE os.id = $1`,
      [id]
    );
    return res.rows[0] || null;
  },

  async criar({ veiculo_id, descricao, status = 'Aguardando', valor_orcamento = 0, data_entrada = null, data_finalizacao = null }) {
    const res = await query(
      `INSERT INTO oltp.ordens_servico (veiculo_id, descricao, status, valor_orcamento, data_entrada, data_finalizacao)
       VALUES ($1, $2, $3, $4, COALESCE($5, CURRENT_TIMESTAMP), $6)
       RETURNING id, veiculo_id, descricao, status, valor_orcamento, data_entrada, data_finalizacao, criado_em`,
      [veiculo_id, descricao, status, valor_orcamento, data_entrada, data_finalizacao]
    );
    return res.rows[0];
  },

  async atualizar(id, { veiculo_id, descricao, status, valor_orcamento, data_finalizacao }) {
    const res = await query(
      `UPDATE oltp.ordens_servico
       SET veiculo_id = $1, descricao = $2, status = $3, valor_orcamento = $4, data_finalizacao = $5
       WHERE id = $6
       RETURNING id, veiculo_id, descricao, status, valor_orcamento, data_entrada, data_finalizacao, criado_em`,
      [veiculo_id, descricao, status, valor_orcamento, data_finalizacao, id]
    );
    return res.rows[0] || null;
  },

  async atualizarStatus(id, status, data_finalizacao) {
    const res = await query(
      `UPDATE oltp.ordens_servico
       SET status = $1, data_finalizacao = $2
       WHERE id = $3
       RETURNING id, veiculo_id, descricao, status, valor_orcamento, data_entrada, data_finalizacao, criado_em`,
      [status, data_finalizacao, id]
    );
    return res.rows[0] || null;
  },

  async deletar(id) {
    const res = await query(
      `DELETE FROM oltp.ordens_servico
       WHERE id = $1
       RETURNING id`,
      [id]
    );
    return res.rows[0] || null;
  }
};
