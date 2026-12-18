import { query } from '../config/db.js';

export const dashboardRepository = {
  async obterIndicadores() {
    // 1. Contagem por status e valor total orçado
    const resStatus = await query(`
      SELECT 
        status,
        COUNT(*)::INT as quantidade,
        COALESCE(SUM(valor_orcamento), 0)::NUMERIC as valor_total
      FROM oltp.ordens_servico
      GROUP BY status
    `);

    // 2. Veículos atualmente no pátio (veículos com OS em 'Aguardando' ou 'Em Manutenção')
    const resPatio = await query(`
      SELECT COUNT(DISTINCT veiculo_id)::INT as veiculos_no_patio
      FROM oltp.ordens_servico
      WHERE status IN ('Aguardando', 'Em Manutenção')
    `);

    // 3. Totais gerais
    const resTotais = await query(`
      SELECT 
        COUNT(*)::INT as total_os,
        COALESCE(SUM(valor_orcamento), 0)::NUMERIC as valor_total_orcado
      FROM oltp.ordens_servico
    `);

    return {
      status_distribuicao: resStatus.rows,
      veiculos_no_patio: resPatio.rows[0]?.veiculos_no_patio || 0,
      total_os: resTotais.rows[0]?.total_os || 0,
      valor_total_orcado: Number(resTotais.rows[0]?.valor_total_orcado || 0)
    };
  }
};
