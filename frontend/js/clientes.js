import { api, showToast, setButtonLoading, showFormError } from './api.js';
import { veiculosModule } from './veiculos.js';

let clientesLista = [];

export const clientesModule = {
  getLista() {
    return clientesLista;
  },
  async carregar() {
    const tbody = document.getElementById('tbody-clientes');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty"><i class="fa-solid fa-spinner fa-spin"></i> Carregando clientes...</td></tr>';
    }
    try {
      clientesLista = await api.get('/clientes');
      this.renderizar(document.getElementById('filtro-cliente')?.value || '');
      this.atualizarSelects();
    } catch (err) {
      showToast(`Erro ao carregar clientes: ${err.message}`, 'error');
    }
  },

  renderizar(filtro = '') {
    const tbody = document.getElementById('tbody-clientes');
    if (!tbody) return;

    const termo = filtro.toLowerCase().trim();
    const filtrados = clientesLista.filter(c =>
      c.nome.toLowerCase().includes(termo) ||
      c.cpf_cnpj.toLowerCase().includes(termo) ||
      (c.email && c.email.toLowerCase().includes(termo)) ||
      c.telefone.includes(termo)
    );

    if (filtrados.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty">Nenhum cliente cadastrado ou encontrado.</td></tr>';
      return;
    }

    tbody.innerHTML = filtrados.map(c => `
      <tr>
        <td><strong>#${c.id}</strong></td>
        <td><strong>${c.nome}</strong></td>
        <td><code>${c.cpf_cnpj}</code></td>
        <td>${c.telefone}</td>
        <td>${c.email || '<span style="color:var(--text-muted);">-</span>'}</td>
        <td>
          <div class="os-actions">
            <button class="btn btn-secondary btn-sm" onclick="window.editarCliente(${c.id})" title="Editar">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button class="btn btn-danger btn-sm" onclick="window.excluirCliente(${c.id})" title="Excluir">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  atualizarSelects() {
    const selectVeiculo = document.getElementById('veiculo-cliente-id');
    const selectFiltro = document.getElementById('filtro-veiculo-cliente');

    if (selectVeiculo) {
      const valorAtual = selectVeiculo.value;
      selectVeiculo.innerHTML = '<option value="">Selecione o proprietário...</option>' +
        clientesLista.map(c => `<option value="${c.id}">${c.nome} (${c.cpf_cnpj})</option>`).join('');
      selectVeiculo.value = valorAtual;
    }

    if (selectFiltro) {
      const valorAtual = selectFiltro.value;
      selectFiltro.innerHTML = '<option value="">Todos os Clientes</option>' +
        clientesLista.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');
      selectFiltro.value = valorAtual;
    }
  },

  abrirModal(cliente = null) {
    const modal = document.getElementById('modal-cliente');
    const form = document.getElementById('form-cliente');
    form.reset();
    showFormError('cliente-form-error', '');

    const toggleWrapper = document.getElementById('cliente-veiculo-toggle-wrapper');
    const incluirCheck = document.getElementById('cliente-incluir-veiculo');
    const veicFields = document.getElementById('cliente-veiculo-fields');

    if (incluirCheck) incluirCheck.checked = false;
    if (veicFields) veicFields.style.display = 'none';

    if (cliente) {
      document.getElementById('modal-cliente-title').textContent = 'Editar Cliente';
      document.getElementById('cliente-id').value = cliente.id;
      document.getElementById('cliente-nome').value = cliente.nome;
      document.getElementById('cliente-cpf').value = cliente.cpf_cnpj;
      document.getElementById('cliente-telefone').value = cliente.telefone;
      document.getElementById('cliente-email').value = cliente.email || '';
      if (toggleWrapper) toggleWrapper.style.display = 'none';
    } else {
      document.getElementById('modal-cliente-title').textContent = 'Novo Cliente';
      document.getElementById('cliente-id').value = '';
      if (toggleWrapper) toggleWrapper.style.display = 'block';
    }

    modal.classList.add('open');
  },

  fecharModal() {
    document.getElementById('modal-cliente').classList.remove('open');
  },

  async salvar(event) {
    event.preventDefault();
    showFormError('cliente-form-error', '');

    const id = document.getElementById('cliente-id').value;
    const nome = document.getElementById('cliente-nome').value.trim();
    const cpf_cnpj = document.getElementById('cliente-cpf').value.trim();
    const telefone = document.getElementById('cliente-telefone').value.trim();
    const email = document.getElementById('cliente-email').value.trim();

    if (nome.length < 3) {
      showFormError('cliente-form-error', 'O nome deve ter pelo menos 3 caracteres.');
      return;
    }
    if (cpf_cnpj.length < 11) {
      showFormError('cliente-form-error', 'Informe um CPF ou CNPJ válido.');
      return;
    }
    if (telefone.length < 8) {
      showFormError('cliente-form-error', 'Informe um telefone válido.');
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFormError('cliente-form-error', 'Informe um endereço de e-mail válido.');
      return;
    }

    const dados = {
      nome,
      cpf_cnpj,
      telefone,
      email: email || null
    };

    const incluirVeiculo = !id && document.getElementById('cliente-incluir-veiculo')?.checked;
    let veiculoDados = null;

    if (incluirVeiculo) {
      const placa = document.getElementById('cliente-veic-placa').value.trim().toUpperCase();
      const marca = document.getElementById('cliente-veic-marca').value.trim();
      const modelo = document.getElementById('cliente-veic-modelo').value.trim();
      const ano = parseInt(document.getElementById('cliente-veic-ano').value, 10);
      const cor = document.getElementById('cliente-veic-cor').value.trim();

      if (placa.length < 7) {
        showFormError('cliente-form-error', 'Informe uma placa válida com pelo menos 7 caracteres.');
        return;
      }
      if (!marca || !modelo || !cor) {
        showFormError('cliente-form-error', 'Preencha marca, modelo e cor do veículo.');
        return;
      }
      if (Number.isNaN(ano) || ano < 1950 || ano > 2050) {
        showFormError('cliente-form-error', 'Informe um ano de fabricação válido (1950 a 2050).');
        return;
      }
      veiculoDados = { placa, marca, modelo, ano, cor };
    }

    const btn = document.getElementById('btn-salvar-cliente');
    setButtonLoading(btn, true, 'Salvando...');

    try {
      if (id) {
        await api.put(`/clientes/${id}`, dados);
        if (veiculoDados) {
          await api.post('/veiculos', { ...veiculoDados, cliente_id: parseInt(id, 10) });
          showToast('Cliente atualizado e veículo cadastrado com sucesso!', 'success');
        } else {
          showToast('Cliente atualizado com sucesso!', 'success');
        }
      } else {
        const novoCliente = await api.post('/clientes', dados);
        if (veiculoDados) {
          document.getElementById('cliente-id').value = novoCliente.id;
          await api.post('/veiculos', { ...veiculoDados, cliente_id: novoCliente.id });
          showToast('Cliente e veículo cadastrados com sucesso!', 'success');
        } else {
          showToast('Cliente cadastrado com sucesso!', 'success');
        }
      }
      this.fecharModal();
      await Promise.all([this.carregar(), veiculosModule.carregar()]);
    } catch (err) {
      showFormError('cliente-form-error', err.message);
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  },

  async excluir(id) {
    if (!confirm('Deseja realmente remover este cliente? (A ação será bloqueada caso haja veículos vinculados)')) {
      return;
    }

    try {
      await api.delete(`/clientes/${id}`);
      showToast('Cliente excluído com sucesso!', 'success');
      await this.carregar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  init() {
    document.getElementById('btn-novo-cliente')?.addEventListener('click', () => this.abrirModal());
    document.getElementById('form-cliente')?.addEventListener('submit', (e) => this.salvar(e));

    document.getElementById('cliente-incluir-veiculo')?.addEventListener('change', (e) => {
      const fields = document.getElementById('cliente-veiculo-fields');
      if (fields) fields.style.display = e.target.checked ? 'block' : 'none';
    });

    document.getElementById('filtro-cliente')?.addEventListener('input', (e) => {
      this.renderizar(e.target.value);
    });

    window.editarCliente = (id) => {
      const cliente = clientesLista.find(c => c.id === id);
      if (cliente) this.abrirModal(cliente);
    };

    window.excluirCliente = (id) => this.excluir(id);

    this.carregar();
  }
};
