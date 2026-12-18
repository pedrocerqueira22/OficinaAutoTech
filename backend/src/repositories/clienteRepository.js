import { query } from '../config/db.js';

export const clienteRepository = {
  async listar() {
    const res = await query(
      `SELECT id, nome, cpf_cnpj, telefone, email, criado_em 
       FROM oltp.clientes 
       ORDER BY id DESC`
    );
    return res.rows;
  },

  async buscarPorId(id) {
    const res = await query(
      `SELECT id, nome, cpf_cnpj, telefone, email, criado_em 
       FROM oltp.clientes 
       WHERE id = $1`,
      [id]
    );
    return res.rows[0] || null;
  },

  async buscarPorCpfCnpj(cpf_cnpj) {
    const res = await query(
      `SELECT id, nome, cpf_cnpj, telefone, email, criado_em 
       FROM oltp.clientes 
       WHERE cpf_cnpj = $1`,
      [cpf_cnpj]
    );
    return res.rows[0] || null;
  },

  async criar({ nome, cpf_cnpj, telefone, email }) {
    const res = await query(
      `INSERT INTO oltp.clientes (nome, cpf_cnpj, telefone, email)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nome, cpf_cnpj, telefone, email, criado_em`,
      [nome, cpf_cnpj, telefone, email]
    );
    return res.rows[0];
  },

  async atualizar(id, { nome, cpf_cnpj, telefone, email }) {
    const res = await query(
      `UPDATE oltp.clientes
       SET nome = $1, cpf_cnpj = $2, telefone = $3, email = $4
       WHERE id = $5
       RETURNING id, nome, cpf_cnpj, telefone, email, criado_em`,
      [nome, cpf_cnpj, telefone, email, id]
    );
    return res.rows[0] || null;
  },

  async deletar(id) {
    const res = await query(
      `DELETE FROM oltp.clientes 
       WHERE id = $1 
       RETURNING id`,
      [id]
    );
    return res.rows[0] || null;
  },

  async contarVeiculosVinculados(id) {
    const res = await query(
      `SELECT COUNT(*)::INT as total 
       FROM oltp.veiculos 
       WHERE cliente_id = $1`,
      [id]
    );
    return res.rows[0].total;
  }
};
