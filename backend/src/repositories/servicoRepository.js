import { query } from '../config/db.js';

export const servicoRepository = {
  async listar() {
    const res = await query(
      `SELECT id, nome, descricao, preco, criado_em
       FROM oltp.servicos
       ORDER BY nome ASC`
    );
    return res.rows;
  },

  async buscarPorId(id) {
    const res = await query(
      `SELECT id, nome, descricao, preco, criado_em
       FROM oltp.servicos
       WHERE id = $1`,
      [id]
    );
    return res.rows[0] || null;
  },

  async criar({ nome, descricao, preco }) {
    const res = await query(
      `INSERT INTO oltp.servicos (nome, descricao, preco)
       VALUES ($1, $2, $3)
       RETURNING id, nome, descricao, preco, criado_em`,
      [nome, descricao, preco]
    );
    return res.rows[0];
  },

  async atualizar(id, { nome, descricao, preco }) {
    const res = await query(
      `UPDATE oltp.servicos
       SET nome = $1, descricao = $2, preco = $3
       WHERE id = $4
       RETURNING id, nome, descricao, preco, criado_em`,
      [nome, descricao, preco, id]
    );
    return res.rows[0] || null;
  },

  async deletar(id) {
    const res = await query(
      `DELETE FROM oltp.servicos WHERE id = $1 RETURNING id`,
      [id]
    );
    return res.rows[0] || null;
  },

  async contarItensVinculados(id) {
    const res = await query(
      `SELECT COUNT(*)::INT AS total FROM oltp.itens_os WHERE servico_id = $1`,
      [id]
    );
    return res.rows[0].total;
  }
};
