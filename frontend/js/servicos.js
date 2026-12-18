import { api, showToast, formatCurrency, setButtonLoading, showFormError } from './api.js';

let servicosLista = [];

export const servicosModule = {
  getLista() {
    return servicosLista;
  },

  async carregar() {
    const tbody = document.getElementById('tbody-servicos');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="5" class="table-empty"><i class="fa-solid fa-spinner fa-spin"></i> Carregando serviços...</td></tr>';
    }
    try {
      servicosLista = await api.get('/servicos');
      this.renderizar(document.getElementById('filtro-servico')?.value || '');
    } catch (err) {
      showToast(`Erro ao carregar serviços: ${err.message}`, 'error');
    }
  },

  renderizar(filtro = '') {
    const tbody = document.getElementById('tbody-servicos');
    if (!tbody) return;

    const termo = filtro.toLowerCase().trim();
    const filtrados = servicosLista.filter(s =>
      s.nome.toLowerCase().includes(termo) ||
      (s.descricao && s.descricao.toLowerCase().includes(termo))
    );

    if (filtrados.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="table-empty">Nenhum serviço cadastrado ou encontrado.</td></tr>';
      return;
    }

    tbody.innerHTML = filtrados.map(s => `
      <tr>
        <td><strong>#${s.id}</strong></td>
        <td><strong>${s.nome}</strong></td>
        <td>${s.descricao || '<span style="color:var(--text-muted);">-</span>'}</td>
        <td style="color: var(--success); font-weight: 700;">${formatCurrency(s.preco)}</td>
        <td>
          <div class="os-actions">
            <button class="btn btn-secondary btn-sm" onclick="window.editarServico(${s.id})" title="Editar">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button class="btn btn-danger btn-sm" onclick="window.excluirServico(${s.id})" title="Excluir">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  abrirModal(servico = null) {
    const modal = document.getElementById('modal-servico');
    const form = document.getElementById('form-servico');
    form.reset();
    showFormError('servico-form-error', '');

    if (servico) {
      document.getElementById('modal-servico-title').textContent = 'Editar Serviço';
      document.getElementById('servico-id').value = servico.id;
      document.getElementById('servico-nome').value = servico.nome;
      document.getElementById('servico-preco').value = servico.preco;
      document.getElementById('servico-descricao').value = servico.descricao || '';
    } else {
      document.getElementById('modal-servico-title').textContent = 'Novo Serviço';
      document.getElementById('servico-id').value = '';
    }

    modal.classList.add('open');
  },

  fecharModal() {
    document.getElementById('modal-servico').classList.remove('open');
  },

  async salvar(event) {
    event.preventDefault();
    showFormError('servico-form-error', '');

    const id = document.getElementById('servico-id').value;
    const nome = document.getElementById('servico-nome').value.trim();
    const preco = parseFloat(document.getElementById('servico-preco').value);
    const descricao = document.getElementById('servico-descricao').value.trim();

    if (nome.length < 2) {
      showFormError('servico-form-error', 'Informe o nome do serviço.');
      return;
    }
    if (Number.isNaN(preco) || preco < 0) {
      showFormError('servico-form-error', 'Informe um preço válido.');
      return;
    }

    const dados = { nome, preco, descricao: descricao || null };
    const btn = document.getElementById('btn-salvar-servico');
    setButtonLoading(btn, true, 'Salvando...');

    try {
      if (id) {
        await api.put(`/servicos/${id}`, dados);
        showToast('Serviço atualizado com sucesso!', 'success');
      } else {
        await api.post('/servicos', dados);
        showToast('Serviço cadastrado com sucesso!', 'success');
      }
      this.fecharModal();
      await this.carregar();
    } catch (err) {
      showFormError('servico-form-error', err.message);
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  },

  async excluir(id) {
    if (!confirm('Deseja realmente remover este serviço? (Bloqueado se vinculado a alguma OS)')) return;

    try {
      await api.delete(`/servicos/${id}`);
      showToast('Serviço removido com sucesso!', 'success');
      await this.carregar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  init() {
    document.getElementById('btn-novo-servico')?.addEventListener('click', () => this.abrirModal());
    document.getElementById('form-servico')?.addEventListener('submit', (e) => this.salvar(e));
    document.getElementById('filtro-servico')?.addEventListener('input', (e) => this.renderizar(e.target.value));

    window.editarServico = (id) => {
      const servico = servicosLista.find(s => s.id === id);
      if (servico) this.abrirModal(servico);
    };
    window.excluirServico = (id) => this.excluir(id);

    this.carregar();
  }
};
