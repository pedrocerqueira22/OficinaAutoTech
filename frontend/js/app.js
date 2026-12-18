import { dashboardModule } from './dashboard.js';
import { clientesModule } from './clientes.js';
import { veiculosModule } from './veiculos.js';
import { kanbanModule } from './kanban.js';
import { pecasModule } from './pecas.js';
import { servicosModule } from './servicos.js';

// Tema (Escuro / Claro) e Cor de Destaque (Laranja / Azul Elétrico)
function setupAppearance() {
  const html = document.documentElement;
  const savedTheme = localStorage.getItem('autotech_theme') || 'dark';
  const savedAccent = localStorage.getItem('autotech_accent') || 'orange';

  applyTheme(savedTheme);
  applyAccent(savedAccent);

  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    const current = html.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('autotech_theme', next);
  });

  document.querySelectorAll('[data-accent-choice]').forEach(btn => {
    btn.addEventListener('click', () => {
      const accent = btn.getAttribute('data-accent-choice');
      applyAccent(accent);
      localStorage.setItem('autotech_accent', accent);
    });
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const icon = document.getElementById('theme-icon');
  const label = document.getElementById('theme-label');
  if (icon && label) {
    if (theme === 'light') {
      icon.className = 'fa-solid fa-sun';
      label.textContent = 'Claro';
    } else {
      icon.className = 'fa-solid fa-moon';
      label.textContent = 'Escuro';
    }
  }
}

function applyAccent(accent) {
  document.documentElement.setAttribute('data-accent', accent);
  document.querySelectorAll('[data-accent-choice]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-accent-choice') === accent);
  });
}

// Menu Lateral Responsivo (Mobile Drawer)
function setupSidebarDrawer() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');

  const closeDrawer = () => {
    sidebar?.classList.remove('open');
    backdrop?.classList.remove('open');
  };

  document.getElementById('btn-menu-toggle')?.addEventListener('click', () => {
    sidebar?.classList.add('open');
    backdrop?.classList.add('open');
  });

  document.getElementById('btn-menu-close')?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);

  return closeDrawer;
}

// Gerenciador de Abas SPA
function setupTabs(closeDrawer) {
  const tabs = document.querySelectorAll('.nav-btn');
  const panes = document.querySelectorAll('.tab-pane');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panes.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const targetPane = document.getElementById(tab.dataset.tab);
      if (targetPane) {
        targetPane.classList.add('active');
      }

      closeDrawer();

      if (tab.dataset.tab === 'tab-dashboard') {
        dashboardModule.carregarIndicadores();
        dashboardModule.carregarRelatoriosDW();
        dashboardModule.carregarGraficosDW();
      } else if (tab.dataset.tab === 'tab-kanban') {
        kanbanModule.carregar();
      } else if (tab.dataset.tab === 'tab-veiculos') {
        veiculosModule.carregar();
      } else if (tab.dataset.tab === 'tab-clientes') {
        clientesModule.carregar();
      } else if (tab.dataset.tab === 'tab-pecas') {
        pecasModule.carregar();
      } else if (tab.dataset.tab === 'tab-servicos') {
        servicosModule.carregar();
      }
    });
  });
}

// Fechamento de modais ao clicar no overlay ou no botão fechar [data-close]
function setupModals() {
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modalId = btn.getAttribute('data-close');
      document.getElementById(modalId)?.classList.remove('open');
    });
  });

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.classList.remove('open');
      }
    });
  });
}

// Polling de 10 segundos para atualização em tempo real
function setupPolling() {
  setInterval(async () => {
    try {
      const activeTab = document.querySelector('.nav-btn.active')?.dataset.tab;
      await dashboardModule.carregarIndicadores();

      if (activeTab === 'tab-kanban') {
        await kanbanModule.carregar();
      } else if (activeTab === 'tab-dashboard') {
        await dashboardModule.carregarRelatoriosDW();
      }

      const indicator = document.getElementById('live-indicator-text');
      if (indicator) {
        indicator.textContent = 'Sincronizado!';
        setTimeout(() => {
          indicator.textContent = 'Ao vivo (10s)';
        }, 1500);
      }
    } catch (err) {
      console.warn('Erro durante polling periódico:', err);
    }
  }, 10000);
}

// Inicialização da Aplicação
document.addEventListener('DOMContentLoaded', () => {
  setupAppearance();
  const closeDrawer = setupSidebarDrawer();
  setupTabs(closeDrawer);
  setupModals();

  dashboardModule.init();
  clientesModule.init();
  veiculosModule.init();
  pecasModule.init();
  servicosModule.init();
  kanbanModule.init();

  setupPolling();
});
