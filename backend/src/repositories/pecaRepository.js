import { query } from '../config/db.js';

export const pecaRepository = {
  async listar() {
    const res = await query(
      `SELECT id, nome, codigo, preco_venda, estoque, criado_em
       FROM oltp.pecas
       ORDER BY nome ASC`
    );
    return res.rows;
  },

  async buscarPorId(id) {
    const res = await query(
      `SELECT id, nome, codigo, preco_venda, estoque, criado_em
       FROM oltp.pecas
       WHERE id = $1`,
      [id]
    );
    return res.rows[0] || null;
  },

  async buscarPorCodigo(codigo) {
    const res = await query(
      `SELECT id, nome, codigo, preco_venda, estoque, criado_em
       FROM oltp.pecas
       WHERE UPPER(codigo) = UPPER($1)`,
      [codigo]
    );
    return res.rows[0] || null;
  },

  async criar({ nome, codigo, preco_venda, estoque }) {
    const res = await query(
      `INSERT INTO oltp.pecas (nome, codigo, preco_venda, estoque)
       VALUES ($1, UPPER($2), $3, $4)
       RETURNING id, nome, codigo, preco_venda, estoque, criado_em`,
      [nome, codigo, preco_venda, estoque]
    );
    return res.rows[0];
  },

  async atualizar(id, { nome, codigo, preco_venda, estoque }) {
    const res = await query(
      `UPDATE oltp.pecas
       SET nome = $1, codigo = UPPER($2), preco_venda = $3, estoque = $4
       WHERE id = $5
       RETURNING id, nome, codigo, preco_venda, estoque, criado_em`,
      [nome, codigo, preco_venda, estoque, id]
    );
    return res.rows[0] || null;
  },

  async deletar(id) {
    const res = await query(
      `DELETE FROM oltp.pecas WHERE id = $1 RETURNING id`,
      [id]
    );
    return res.rows[0] || null;
  },

  async contarItensVinculados(id) {
    const res = await query(
      `SELECT COUNT(*)::INT AS total FROM oltp.itens_os WHERE peca_id = $1`,
      [id]
    );
    return res.rows[0].total;
  }
};
