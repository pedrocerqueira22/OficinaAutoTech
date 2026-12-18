import { query } from '../config/db.js';

export const veiculoRepository = {
  async listar(clienteId = null) {
    let sql = `
      SELECT 
        v.id, v.cliente_id, v.placa, v.marca, v.modelo, v.ano, v.cor, v.criado_em,
        c.nome as cliente_nome, c.cpf_cnpj as cliente_cpf_cnpj
      FROM oltp.veiculos v
      JOIN oltp.clientes c ON v.cliente_id = c.id
    `;
    const params = [];

    if (clienteId) {
      sql += ` WHERE v.cliente_id = $1`;
      params.push(clienteId);
    }

    sql += ` ORDER BY v.id DESC`;

    const res = await query(sql, params);
    return res.rows;
  },

  async buscarPorId(id) {
    const res = await query(
      `SELECT 
        v.id, v.cliente_id, v.placa, v.marca, v.modelo, v.ano, v.cor, v.criado_em,
        c.nome as cliente_nome, c.cpf_cnpj as cliente_cpf_cnpj
       FROM oltp.veiculos v
       JOIN oltp.clientes c ON v.cliente_id = c.id
       WHERE v.id = $1`,
      [id]
    );
    return res.rows[0] || null;
  },

  async buscarPorPlaca(placa) {
    const res = await query(
      `SELECT id, cliente_id, placa, marca, modelo, ano, cor, criado_em
       FROM oltp.veiculos
       WHERE UPPER(placa) = UPPER($1)`,
      [placa]
    );
    return res.rows[0] || null;
  },

  async criar({ cliente_id, placa, marca, modelo, ano, cor }) {
    const res = await query(
      `INSERT INTO oltp.veiculos (cliente_id, placa, marca, modelo, ano, cor)
       VALUES ($1, UPPER($2), $3, $4, $5, $6)
       RETURNING id, cliente_id, placa, marca, modelo, ano, cor, criado_em`,
      [cliente_id, placa.trim(), marca.trim(), modelo.trim(), ano, cor.trim()]
    );
    return res.rows[0];
  },

  async atualizar(id, { cliente_id, placa, marca, modelo, ano, cor }) {
    const res = await query(
      `UPDATE oltp.veiculos
       SET cliente_id = $1, placa = UPPER($2), marca = $3, modelo = $4, ano = $5, cor = $6
       WHERE id = $7
       RETURNING id, cliente_id, placa, marca, modelo, ano, cor, criado_em`,
      [cliente_id, placa.trim(), marca.trim(), modelo.trim(), ano, cor.trim(), id]
    );
    return res.rows[0] || null;
  },

  async deletar(id) {
    const res = await query(
      `DELETE FROM oltp.veiculos
       WHERE id = $1
       RETURNING id`,
      [id]
    );
    return res.rows[0] || null;
  },

  async contarOrdensServicoVinculadas(id) {
    const res = await query(
      `SELECT COUNT(*)::INT as total
       FROM oltp.ordens_servico
       WHERE veiculo_id = $1`,
      [id]
    );
    return res.rows[0].total;
  }
};
