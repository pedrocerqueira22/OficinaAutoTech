import { api, showToast, setButtonLoading, showFormError } from './api.js';

let veiculosLista = [];

export const veiculosModule = {
  getLista() {
    return veiculosLista;
  },

  async carregar() {
    const tbody = document.getElementById('tbody-veiculos');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty"><i class="fa-solid fa-spinner fa-spin"></i> Carregando veículos...</td></tr>';
    }
    try {
      const clienteId = document.getElementById('filtro-veiculo-cliente')?.value || '';
      const endpoint = clienteId ? `/veiculos?clienteId=${clienteId}` : '/veiculos';
      veiculosLista = await api.get(endpoint);
      this.renderizar(document.getElementById('filtro-veiculo')?.value || '');
      this.atualizarSelectsOS();
    } catch (err) {
      showToast(`Erro ao carregar veículos: ${err.message}`, 'error');
    }
  },

  renderizar(filtro = '') {
    const tbody = document.getElementById('tbody-veiculos');
    if (!tbody) return;

    const termo = filtro.toLowerCase().trim();
    const filtrados = veiculosLista.filter(v =>
      v.placa.toLowerCase().includes(termo) ||
      v.marca.toLowerCase().includes(termo) ||
      v.modelo.toLowerCase().includes(termo) ||
      (v.cliente_nome && v.cliente_nome.toLowerCase().includes(termo))
    );

    if (filtrados.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty">Nenhum veículo cadastrado ou encontrado.</td></tr>';
      return;
    }

    tbody.innerHTML = filtrados.map(v => `
      <tr>
        <td><span class="os-plate">${v.placa}</span></td>
        <td><strong>${v.marca}</strong> ${v.modelo}</td>
        <td>${v.ano}</td>
        <td>${v.cor}</td>
        <td>${v.cliente_nome || '-'}</td>
        <td>
          <div class="os-actions">
            <button class="btn btn-secondary btn-sm" onclick="window.editarVeiculo(${v.id})" title="Editar">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button class="btn btn-danger btn-sm" onclick="window.excluirVeiculo(${v.id})" title="Excluir">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  atualizarSelectsOS() {
    const selectOS = document.getElementById('os-veiculo-id');
    if (!selectOS) return;

    const valorAtual = selectOS.value;
    selectOS.innerHTML = '<option value="">Selecione o veículo...</option>' +
      veiculosLista.map(v => `<option value="${v.id}">${v.placa} - ${v.marca} ${v.modelo} (${v.cliente_nome})</option>`).join('');
    selectOS.value = valorAtual;
  },

  abrirModal(veiculo = null) {
    const modal = document.getElementById('modal-veiculo');
    const form = document.getElementById('form-veiculo');
    form.reset();
    showFormError('veiculo-form-error', '');

    if (veiculo) {
      document.getElementById('modal-veiculo-title').textContent = 'Editar Veículo';
      document.getElementById('veiculo-id').value = veiculo.id;
      document.getElementById('veiculo-cliente-id').value = veiculo.cliente_id;
      document.getElementById('veiculo-placa').value = veiculo.placa;
      document.getElementById('veiculo-marca').value = veiculo.marca;
      document.getElementById('veiculo-modelo').value = veiculo.modelo;
      document.getElementById('veiculo-ano').value = veiculo.ano;
      document.getElementById('veiculo-cor').value = veiculo.cor;
    } else {
      document.getElementById('modal-veiculo-title').textContent = 'Novo Veículo';
      document.getElementById('veiculo-id').value = '';
    }

    modal.classList.add('open');
  },

  fecharModal() {
    document.getElementById('modal-veiculo').classList.remove('open');
  },

  async salvar(event) {
    event.preventDefault();
    showFormError('veiculo-form-error', '');

    const id = document.getElementById('veiculo-id').value;
    const clienteId = parseInt(document.getElementById('veiculo-cliente-id').value, 10);
    const placa = document.getElementById('veiculo-placa').value.trim().toUpperCase();
    const marca = document.getElementById('veiculo-marca').value.trim();
    const modelo = document.getElementById('veiculo-modelo').value.trim();
    const ano = parseInt(document.getElementById('veiculo-ano').value, 10);
    const cor = document.getElementById('veiculo-cor').value.trim();

    if (!clienteId) {
      showFormError('veiculo-form-error', 'Selecione o proprietário do veículo.');
      return;
    }
    if (placa.length < 7) {
      showFormError('veiculo-form-error', 'Informe uma placa válida com pelo menos 7 caracteres.');
      return;
    }
    if (!marca || !modelo || !cor) {
      showFormError('veiculo-form-error', 'Preencha marca, modelo e cor do veículo.');
      return;
    }
    if (Number.isNaN(ano) || ano < 1950 || ano > 2050) {
      showFormError('veiculo-form-error', 'Informe um ano de fabricação válido (1950 a 2050).');
      return;
    }

    const dados = { cliente_id: clienteId, placa, marca, modelo, ano, cor };
    const btn = document.getElementById('btn-salvar-veiculo');
    setButtonLoading(btn, true, 'Salvando...');

    try {
      if (id) {
        await api.put(`/veiculos/${id}`, dados);
        showToast('Veículo atualizado com sucesso!', 'success');
      } else {
        await api.post('/veiculos', dados);
        showToast('Veículo cadastrado com sucesso!', 'success');
      }
      this.fecharModal();
      await this.carregar();
    } catch (err) {
      showFormError('veiculo-form-error', err.message);
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  },

  async excluir(id) {
    if (!confirm('Deseja realmente remover este veículo? (A ação será bloqueada caso haja ordens de serviço vinculadas)')) {
      return;
    }

    try {
      await api.delete(`/veiculos/${id}`);
      showToast('Veículo excluído com sucesso!', 'success');
      await this.carregar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  init() {
    document.getElementById('btn-novo-veiculo')?.addEventListener('click', () => this.abrirModal());
    document.getElementById('form-veiculo')?.addEventListener('submit', (e) => this.salvar(e));

    document.getElementById('filtro-veiculo')?.addEventListener('input', (e) => {
      this.renderizar(e.target.value);
    });

    document.getElementById('filtro-veiculo-cliente')?.addEventListener('change', () => {
      this.carregar();
    });

    window.editarVeiculo = (id) => {
      const veiculo = veiculosLista.find(v => v.id === id);
      if (veiculo) this.abrirModal(veiculo);
    };

    window.excluirVeiculo = (id) => this.excluir(id);

    this.carregar();
  }
};
