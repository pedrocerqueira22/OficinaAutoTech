import { query } from '../config/db.js';

export const dwRepository = {
  async executarEtl() {
    const res = await query(`SELECT dw.sp_executar_etl() as resultado`);
    return res.rows[0].resultado;
  },

  async relatorioOrcamentoPorMes() {
    const res = await query(`
      SELECT 
        dt.ano,
        dt.mes,
        dt.nome_mes,
        COUNT(f.sk_fato)::INT AS total_os,
        COALESCE(SUM(f.valor_orcamento), 0)::NUMERIC AS valor_total_orcado,
        COALESCE(ROUND(AVG(f.valor_orcamento), 2), 0)::NUMERIC AS ticket_medio
      FROM dw.fato_ordem_servico f
      JOIN dw.dim_tempo dt ON f.sk_tempo_entrada = dt.sk_tempo
      GROUP BY dt.ano, dt.mes, dt.nome_mes
      ORDER BY dt.ano DESC, dt.mes DESC
    `);
    return res.rows;
  },

  async relatorioOsPorStatus() {
    const res = await query(`
      SELECT 
        ds.nome_status,
        COUNT(f.sk_fato)::INT AS total_os,
        COALESCE(SUM(f.valor_orcamento), 0)::NUMERIC AS valor_total,
        COALESCE(ROUND(AVG(f.dias_em_oficina), 1), 0)::NUMERIC AS media_dias_em_oficina
      FROM dw.fato_ordem_servico f
      JOIN dw.dim_status ds ON f.sk_status = ds.sk_status
      GROUP BY ds.nome_status
      ORDER BY total_os DESC
    `);
    return res.rows;
  },

  async relatorioTopClientes() {
    const res = await query(`
      SELECT 
        dc.nome AS cliente,
        COUNT(f.sk_fato)::INT AS total_os,
        COALESCE(SUM(f.valor_orcamento), 0)::NUMERIC AS valor_total_gasto,
        COALESCE(ROUND(AVG(f.valor_orcamento), 2), 0)::NUMERIC AS ticket_medio
      FROM dw.fato_ordem_servico f
      JOIN dw.dim_cliente dc ON f.sk_cliente = dc.sk_cliente
      GROUP BY dc.sk_cliente, dc.nome
      ORDER BY valor_total_gasto DESC
      LIMIT 5
    `);
    return res.rows;
  },

  async relatorioPecasMaisVendidas() {
    const res = await query(`
      SELECT
        dp.codigo,
        dp.nome,
        SUM(fi.quantidade)::INT AS total_vendido,
        COALESCE(SUM(fi.valor_total), 0)::NUMERIC AS faturamento_total
      FROM dw.fato_item_os fi
      JOIN dw.dim_peca dp ON fi.sk_peca = dp.sk_peca
      WHERE fi.tipo = 'PECA' AND dp.sk_peca <> -1
      GROUP BY dp.sk_peca, dp.codigo, dp.nome
      ORDER BY total_vendido DESC, faturamento_total DESC
      LIMIT 10
    `);
    return res.rows;
  },

  async relatorioServicosMaisRealizados() {
    const res = await query(`
      SELECT
        ds.nome,
        SUM(fi.quantidade)::INT AS total_realizado,
        COALESCE(SUM(fi.valor_total), 0)::NUMERIC AS faturamento_total
      FROM dw.fato_item_os fi
      JOIN dw.dim_servico ds ON fi.sk_servico = ds.sk_servico
      WHERE fi.tipo = 'SERVICO' AND ds.sk_servico <> -1
      GROUP BY ds.sk_servico, ds.nome
      ORDER BY total_realizado DESC, faturamento_total DESC
      LIMIT 10
    `);
    return res.rows;
  },

  async relatorioFaturamentoMensalPorTipo() {
    const res = await query(`
      SELECT
        dt.ano,
        dt.mes,
        dt.nome_mes,
        COALESCE(SUM(CASE WHEN fi.tipo = 'PECA' THEN fi.valor_total ELSE 0 END), 0)::NUMERIC AS faturamento_pecas,
        COALESCE(SUM(CASE WHEN fi.tipo = 'SERVICO' THEN fi.valor_total ELSE 0 END), 0)::NUMERIC AS faturamento_servicos,
        COALESCE(SUM(fi.valor_total), 0)::NUMERIC AS faturamento_total
      FROM dw.fato_item_os fi
      JOIN dw.dim_tempo dt ON fi.sk_tempo = dt.sk_tempo
      GROUP BY dt.ano, dt.mes, dt.nome_mes
      ORDER BY dt.ano ASC, dt.mes ASC
    `);
    return res.rows;
  }
};
