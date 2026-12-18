import { api, showToast, formatCurrency, setButtonLoading } from './api.js';

let chartPecas = null;
let chartServicos = null;
let chartFaturamentoTipo = null;

function getChartColors() {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  return {
    text: isLight ? '#334155' : '#cbd5e1',
    grid: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)'
  };
}

export const dashboardModule = {
  async carregarIndicadores() {
    try {
      const data = await api.get('/dashboard');

      document.getElementById('kpi-veiculos-patio').textContent = data.veiculos_no_patio || 0;
      document.getElementById('kpi-valor-total').textContent = formatCurrency(data.valor_total_orcado || 0);

      let qtdAguardando = 0;
      let qtdManutencao = 0;
      let qtdFinalizado = 0;

      if (data.status_distribuicao && Array.isArray(data.status_distribuicao)) {
        data.status_distribuicao.forEach(item => {
          if (item.status === 'Aguardando') qtdAguardando = item.quantidade;
          if (item.status === 'Em Manutenção') qtdManutencao = item.quantidade;
          if (item.status === 'Finalizado') qtdFinalizado = item.quantidade;
        });
      }

      document.getElementById('kpi-os-aguardando').textContent = qtdAguardando;
      document.getElementById('kpi-os-manutencao').textContent = qtdManutencao;
      document.getElementById('kpi-os-finalizado').textContent = qtdFinalizado;
    } catch (err) {
      console.error('Erro ao carregar indicadores:', err);
    }
  },

  async carregarRelatoriosDW() {
    // 1. Orçamento por Mês
    try {
      const meses = await api.get('/dw/relatorios/orcamento-mes');
      const tbodyMes = document.querySelector('#table-dw-mes tbody');
      if (meses.length === 0) {
        tbodyMes.innerHTML = '<tr><td colspan="3" class="table-empty">Nenhum dado analítico no DW.</td></tr>';
      } else {
        tbodyMes.innerHTML = meses.map(m => `
          <tr>
            <td><strong>${m.nome_mes?.trim()} / ${m.ano}</strong></td>
            <td><span class="badge badge-manutencao">${m.total_os} OS</span></td>
            <td style="color: var(--success); font-weight:700;">${formatCurrency(m.valor_total_orcado)}</td>
          </tr>
        `).join('');
      }
    } catch (err) {
      console.warn('Erro ao carregar relatório mês DW:', err);
    }

    // 2. OS por Status
    try {
      const statusData = await api.get('/dw/relatorios/os-status');
      const tbodyStatus = document.querySelector('#table-dw-status tbody');
      if (statusData.length === 0) {
        tbodyStatus.innerHTML = '<tr><td colspan="3" class="table-empty">Nenhum dado no DW.</td></tr>';
      } else {
        tbodyStatus.innerHTML = statusData.map(s => {
          const badgeClass = s.nome_status === 'Finalizado' ? 'badge-finalizado' :
                             s.nome_status === 'Em Manutenção' ? 'badge-manutencao' : 'badge-aguardando';
          return `
            <tr>
              <td><span class="badge ${badgeClass}">${s.nome_status}</span></td>
              <td><strong>${s.total_os}</strong></td>
              <td>${s.media_dias_em_oficina} dias</td>
            </tr>
          `;
        }).join('');
      }
    } catch (err) {
      console.warn('Erro ao carregar relatório status DW:', err);
    }

    // 3. Top Clientes
    try {
      const topClientes = await api.get('/dw/relatorios/top-clientes');
      const tbodyTop = document.querySelector('#table-dw-clientes tbody');
      if (topClientes.length === 0) {
        tbodyTop.innerHTML = '<tr><td colspan="3" class="table-empty">Nenhum dado no DW.</td></tr>';
      } else {
        tbodyTop.innerHTML = topClientes.map(c => `
          <tr>
            <td><strong>${c.cliente}</strong></td>
            <td>${c.total_os}</td>
            <td style="color: var(--primary-accent); font-weight:700;">${formatCurrency(c.valor_total_gasto)}</td>
          </tr>
        `).join('');
      }
    } catch (err) {
      console.warn('Erro ao carregar relatório top clientes DW:', err);
    }
  },

  async executarETL() {
    const btn = document.getElementById('btn-run-etl');
    try {
      setButtonLoading(btn, true, 'Processando ETL...');
      await api.post('/dw/etl', {});
      await Promise.all([
        this.carregarIndicadores(),
        this.carregarRelatoriosDW(),
        this.carregarGraficosDW()
      ]);
      showToast('Carga ETL executada com sucesso no Data Warehouse!', 'success');
    } catch (err) {
      showToast(`Erro na carga ETL: ${err.message}`, 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  },

  async carregarGraficosDW() {
    if (typeof window.Chart === 'undefined') return;
    const colors = getChartColors();

    // 1. Peças mais vendidas
    try {
      const pecas = await api.get('/dw/relatorios/pecas-mais-vendidas');
      const ctx = document.getElementById('chart-pecas');
      if (ctx) {
        if (chartPecas) chartPecas.destroy();
        chartPecas = new window.Chart(ctx, {
          type: 'bar',
          data: {
            labels: pecas.map(p => p.nome),
            datasets: [{
              label: 'Qtd Vendida',
              data: pecas.map(p => p.total_vendido),
              backgroundColor: 'rgba(255, 107, 53, 0.75)',
              borderColor: '#ff6b35',
              borderWidth: 1,
              borderRadius: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: colors.text } } },
            scales: {
              x: { ticks: { color: colors.text }, grid: { color: colors.grid } },
              y: { beginAtZero: true, ticks: { color: colors.text, stepSize: 1 }, grid: { color: colors.grid } }
            }
          }
        });
      }
    } catch (err) {
      console.warn('Erro gráfico peças:', err);
    }

    // 2. Serviços mais realizados
    try {
      const servicos = await api.get('/dw/relatorios/servicos-mais-realizados');
      const ctx = document.getElementById('chart-servicos');
      if (ctx) {
        if (chartServicos) chartServicos.destroy();
        chartServicos = new window.Chart(ctx, {
          type: 'bar',
          data: {
            labels: servicos.map(s => s.nome),
            datasets: [{
              label: 'Qtd Realizada',
              data: servicos.map(s => s.total_realizado),
              backgroundColor: 'rgba(0, 132, 255, 0.75)',
              borderColor: '#0084ff',
              borderWidth: 1,
              borderRadius: 6
            }]
          },
          options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: colors.text } } },
            scales: {
              x: { beginAtZero: true, ticks: { color: colors.text, stepSize: 1 }, grid: { color: colors.grid } },
              y: { ticks: { color: colors.text }, grid: { color: colors.grid } }
            }
          }
        });
      }
    } catch (err) {
      console.warn('Erro gráfico serviços:', err);
    }

    // 3. Faturamento mensal separado em peças e serviços
    try {
      const mensal = await api.get('/dw/relatorios/faturamento-mensal-tipo');
      const ctx = document.getElementById('chart-faturamento-tipo');
      if (ctx) {
        if (chartFaturamentoTipo) chartFaturamentoTipo.destroy();
        chartFaturamentoTipo = new window.Chart(ctx, {
          type: 'bar',
          data: {
            labels: mensal.map(m => `${m.nome_mes?.trim()}/${m.ano}`),
            datasets: [
              {
                label: 'Peças (R$)',
                data: mensal.map(m => Number(m.faturamento_pecas)),
                backgroundColor: 'rgba(255, 107, 53, 0.8)',
                borderRadius: 6
              },
              {
                label: 'Serviços (R$)',
                data: mensal.map(m => Number(m.faturamento_servicos)),
                backgroundColor: 'rgba(0, 132, 255, 0.8)',
                borderRadius: 6
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: colors.text } } },
            scales: {
              x: { ticks: { color: colors.text }, grid: { color: colors.grid } },
              y: { beginAtZero: true, ticks: { color: colors.text }, grid: { color: colors.grid } }
            }
          }
        });
      }
    } catch (err) {
      console.warn('Erro gráfico faturamento mensal:', err);
    }
  },

  init() {
    document.getElementById('btn-refresh-dashboard')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      setButtonLoading(btn, true, 'Atualizando...');
      await Promise.all([this.carregarIndicadores(), this.carregarRelatoriosDW(), this.carregarGraficosDW()]);
      setButtonLoading(btn, false);
      showToast('Dados do Dashboard atualizados!', 'info');
    });

    document.getElementById('btn-run-etl')?.addEventListener('click', () => {
      this.executarETL();
    });

    this.carregarIndicadores();
    this.carregarRelatoriosDW();
    this.carregarGraficosDW();
  }
};
