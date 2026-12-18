import { api, showToast, formatCurrency, setButtonLoading, showFormError } from './api.js';

let pecasLista = [];
const ESTOQUE_BAIXO_LIMITE = 5;

export const pecasModule = {
  getLista() {
    return pecasLista;
  },

  async carregar() {
    const tbody = document.getElementById('tbody-pecas');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty"><i class="fa-solid fa-spinner fa-spin"></i> Carregando peças...</td></tr>';
    }
    try {
      pecasLista = await api.get('/pecas');
      this.renderizar(document.getElementById('filtro-peca')?.value || '');
      this.atualizarAlertaEstoque();
    } catch (err) {
      showToast(`Erro ao carregar peças: ${err.message}`, 'error');
    }
  },

  atualizarAlertaEstoque() {
    const banner = document.getElementById('pecas-estoque-alerta');
    const texto = document.getElementById('pecas-estoque-alerta-texto');
    if (!banner || !texto) return;

    const criticas = pecasLista.filter(p => Number(p.estoque) <= ESTOQUE_BAIXO_LIMITE);
    if (criticas.length === 0) {
      banner.style.display = 'none';
      return;
    }

    const nomes = criticas.map(p => `${p.nome} (${p.estoque} un.)`).join(', ');
    texto.textContent = `Alerta de Estoque Baixo (${criticas.length}): ${nomes}`;
    banner.style.display = 'flex';
  },

  renderizar(filtro = '') {
    const tbody = document.getElementById('tbody-pecas');
    if (!tbody) return;

    const termo = filtro.toLowerCase().trim();
    const filtradas = pecasLista.filter(p =>
      p.nome.toLowerCase().includes(termo) ||
      p.codigo.toLowerCase().includes(termo)
    );

    if (filtradas.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty">Nenhuma peça cadastrada ou encontrada.</td></tr>';
      return;
    }

    tbody.innerHTML = filtradas.map(p => {
      const est = Number(p.estoque);
      let statusBadge = '<span class="badge badge-finalizado">Normal</span>';
      if (est === 0) {
        statusBadge = '<span class="badge badge-danger"><i class="fa-solid fa-circle-exclamation"></i> Sem Estoque</span>';
      } else if (est <= ESTOQUE_BAIXO_LIMITE) {
        statusBadge = '<span class="badge badge-aguardando"><i class="fa-solid fa-triangle-exclamation"></i> Estoque Baixo</span>';
      }

      return `
        <tr>
          <td><code>${p.codigo}</code></td>
          <td><strong>${p.nome}</strong></td>
          <td style="color: var(--success); font-weight: 700;">${formatCurrency(p.preco_venda)}</td>
          <td><strong>${est}</strong> un.</td>
          <td>${statusBadge}</td>
          <td>
            <div class="os-actions">
              <button class="btn btn-secondary btn-sm" onclick="window.editarPeca(${p.id})" title="Editar">
                <i class="fa-solid fa-pen"></i>
              </button>
              <button class="btn btn-danger btn-sm" onclick="window.excluirPeca(${p.id})" title="Excluir">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  abrirModal(peca = null) {
    const modal = document.getElementById('modal-peca');
    const form = document.getElementById('form-peca');
    form.reset();
    showFormError('peca-form-error', '');

    if (peca) {
      document.getElementById('modal-peca-title').textContent = 'Editar Peça';
      document.getElementById('peca-id').value = peca.id;
      document.getElementById('peca-nome').value = peca.nome;
      document.getElementById('peca-codigo').value = peca.codigo;
      document.getElementById('peca-preco').value = peca.preco_venda;
      document.getElementById('peca-estoque').value = peca.estoque;
    } else {
      document.getElementById('modal-peca-title').textContent = 'Nova Peça';
      document.getElementById('peca-id').value = '';
      document.getElementById('peca-estoque').value = 0;
    }

    modal.classList.add('open');
  },

  fecharModal() {
    document.getElementById('modal-peca').classList.remove('open');
  },

  async salvar(event) {
    event.preventDefault();
    showFormError('peca-form-error', '');

    const id = document.getElementById('peca-id').value;
    const nome = document.getElementById('peca-nome').value.trim();
    const codigo = document.getElementById('peca-codigo').value.trim().toUpperCase();
    const preco_venda = parseFloat(document.getElementById('peca-preco').value);
    const estoque = parseInt(document.getElementById('peca-estoque').value, 10);

    if (nome.length < 2) {
      showFormError('peca-form-error', 'Informe o nome da peça.');
      return;
    }
    if (codigo.length < 2) {
      showFormError('peca-form-error', 'Informe um código único válido.');
      return;
    }
    if (Number.isNaN(preco_venda) || preco_venda < 0) {
      showFormError('peca-form-error', 'Informe um preço de venda válido.');
      return;
    }
    if (Number.isNaN(estoque) || estoque < 0) {
      showFormError('peca-form-error', 'O estoque deve ser maior ou igual a zero.');
      return;
    }

    const dados = { nome, codigo, preco_venda, estoque };
    const btn = document.getElementById('btn-salvar-peca');
    setButtonLoading(btn, true, 'Salvando...');

    try {
      if (id) {
        await api.put(`/pecas/${id}`, dados);
        showToast('Peça atualizada com sucesso!', 'success');
      } else {
        await api.post('/pecas', dados);
        showToast('Peça cadastrada com sucesso!', 'success');
      }
      this.fecharModal();
      await this.carregar();
    } catch (err) {
      showFormError('peca-form-error', err.message);
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  },

  async excluir(id) {
    if (!confirm('Deseja realmente remover esta peça? (Bloqueado se vinculada a alguma OS)')) return;

    try {
      await api.delete(`/pecas/${id}`);
      showToast('Peça removida com sucesso!', 'success');
      await this.carregar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  init() {
    document.getElementById('btn-nova-peca')?.addEventListener('click', () => this.abrirModal());
    document.getElementById('form-peca')?.addEventListener('submit', (e) => this.salvar(e));
    document.getElementById('filtro-peca')?.addEventListener('input', (e) => this.renderizar(e.target.value));

    window.editarPeca = (id) => {
      const peca = pecasLista.find(p => p.id === id);
      if (peca) this.abrirModal(peca);
    };
    window.excluirPeca = (id) => this.excluir(id);

    this.carregar();
  }
};
