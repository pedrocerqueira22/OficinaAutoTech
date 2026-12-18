import { api, showToast, formatCurrency, formatDate, setButtonLoading, showFormError } from './api.js';
import { pecasModule } from './pecas.js';
import { servicosModule } from './servicos.js';
import { clientesModule } from './clientes.js';
import { veiculosModule } from './veiculos.js';

let ordensLista = [];
let draggedOsId = null;
let draggedOsStatus = null;

export const kanbanModule = {
  setLoading(show) {
    const bar = document.getElementById('kanban-loading');
    if (bar) bar.style.display = show ? 'flex' : 'none';
  },

  async carregar() {
    this.setLoading(true);
    try {
      const statusFiltro = document.getElementById('filtro-os-status')?.value || '';
      const endpoint = statusFiltro
        ? `/ordens-servico?status=${encodeURIComponent(statusFiltro)}`
        : '/ordens-servico';
      ordensLista = await api.get(endpoint);
      this.renderizar();
    } catch (err) {
      showToast(`Erro ao carregar Ordens de Serviço: ${err.message}`, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  renderizar() {
    const colAguardando = document.getElementById('kanban-col-aguardando');
    const colManutencao = document.getElementById('kanban-col-manutencao');
    const colFinalizado = document.getElementById('kanban-col-finalizado');

    if (!colAguardando || !colManutencao || !colFinalizado) return;

    const termo = (document.getElementById('filtro-os')?.value || '').toLowerCase().trim();
    const filtradas = ordensLista.filter(os => {
      if (!termo) return true;
      return (
        String(os.id).includes(termo) ||
        (os.placa && os.placa.toLowerCase().includes(termo)) ||
        (os.marca && os.marca.toLowerCase().includes(termo)) ||
        (os.modelo && os.modelo.toLowerCase().includes(termo)) ||
        (os.cliente_nome && os.cliente_nome.toLowerCase().includes(termo)) ||
        (os.descricao && os.descricao.toLowerCase().includes(termo))
      );
    });

    let totalAguardando = 0;
    let totalManutencao = 0;
    let totalFinalizado = 0;

    colAguardando.innerHTML = '';
    colManutencao.innerHTML = '';
    colFinalizado.innerHTML = '';

    filtradas.forEach(os => {
      const cardHtml = this.criarCardHTML(os);

      if (os.status === 'Aguardando') {
        colAguardando.innerHTML += cardHtml;
        totalAguardando++;
      } else if (os.status === 'Em Manutenção') {
        colManutencao.innerHTML += cardHtml;
        totalManutencao++;
      } else if (os.status === 'Finalizado') {
        colFinalizado.innerHTML += cardHtml;
        totalFinalizado++;
      }
    });

    document.getElementById('count-aguardando').textContent = totalAguardando;
    document.getElementById('count-manutencao').textContent = totalManutencao;
    document.getElementById('count-finalizado').textContent = totalFinalizado;

    if (totalAguardando === 0) colAguardando.innerHTML = '<div class="table-empty">Nenhum veículo aguardando</div>';
    if (totalManutencao === 0) colManutencao.innerHTML = '<div class="table-empty">Nenhum veículo em manutenção</div>';
    if (totalFinalizado === 0) colFinalizado.innerHTML = '<div class="table-empty">Nenhuma OS finalizada</div>';

    this.bindCardDragEvents();
  },

  criarCardHTML(os) {
    let botaoTransicao = '';

    if (os.status === 'Aguardando') {
      botaoTransicao = `
        <button class="btn btn-secondary btn-sm" onclick="window.avancarStatusOS(${os.id}, 'Em Manutenção')" title="Iniciar Manutenção">
          <i class="fa-solid fa-play" style="color:var(--status-manutencao)"></i> Iniciar
        </button>
      `;
    } else if (os.status === 'Em Manutenção') {
      botaoTransicao = `
        <button class="btn btn-secondary btn-sm" onclick="window.avancarStatusOS(${os.id}, 'Finalizado')" title="Finalizar Serviço">
          <i class="fa-solid fa-check" style="color:var(--success)"></i> Concluir
        </button>
      `;
    }

    return `
      <div class="os-card" draggable="true" data-os-id="${os.id}" data-os-status="${os.status}">
        <div class="os-card-header">
          <span class="os-code">#OS-${os.id}</span>
          <span class="os-plate">${os.placa || 'PLACA'}</span>
        </div>
        <div class="os-car-info">
          ${os.marca || ''} ${os.modelo || ''} (${os.ano || ''} - ${os.cor || ''})
        </div>
        <div class="os-client-info">
          <i class="fa-solid fa-user"></i> ${os.cliente_nome || 'Cliente'} &bull; ${os.cliente_telefone || ''}
        </div>
        <div class="os-desc">${os.descricao}</div>
        <div class="os-dates">
          <i class="fa-regular fa-clock"></i> Entrada: ${formatDate(os.data_entrada)}
          ${os.data_finalizacao ? `<br><i class="fa-solid fa-check-double"></i> Concluído: ${formatDate(os.data_finalizacao)}` : ''}
        </div>
        <div class="os-card-footer">
          <div class="os-price">${formatCurrency(os.valor_orcamento)}</div>
          <div class="os-actions">
            ${botaoTransicao}
            <button class="btn btn-secondary btn-sm" onclick="window.gerenciarItensOS(${os.id})" title="Peças e Serviços da OS">
              <i class="fa-solid fa-list-check"></i> Itens
            </button>
            <button class="btn btn-secondary btn-sm" onclick="window.editarOS(${os.id})" title="Editar OS">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button class="btn btn-danger btn-sm" onclick="window.excluirOS(${os.id})" title="Excluir OS">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  },

  bindCardDragEvents() {
    document.querySelectorAll('.os-card[draggable="true"]').forEach(card => {
      card.addEventListener('dragstart', (e) => {
        draggedOsId = parseInt(card.dataset.osId, 10);
        draggedOsStatus = card.dataset.osStatus;
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', card.dataset.osId);
      });

      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        draggedOsId = null;
        draggedOsStatus = null;
        document.querySelectorAll('.kanban-col').forEach(col => col.classList.remove('drag-over'));
      });
    });
  },

  setupColumnDropZones() {
    document.querySelectorAll('.kanban-col').forEach(col => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        col.classList.add('drag-over');
      });

      col.addEventListener('dragleave', (e) => {
        if (!col.contains(e.relatedTarget)) {
          col.classList.remove('drag-over');
        }
      });

      col.addEventListener('drop', async (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        const novoStatus = col.dataset.status;
        const osId = draggedOsId || parseInt(e.dataTransfer.getData('text/plain'), 10);

        if (!osId || !novoStatus || novoStatus === draggedOsStatus) return;
        await this.avancarStatus(osId, novoStatus);
      });
    });
  },

  async avancarStatus(id, novoStatus) {
    this.setLoading(true);
    try {
      await api.patch(`/ordens-servico/${id}/status`, { status: novoStatus });
      showToast(`Status da OS #${id} atualizado para "${novoStatus}"!`, 'success');
      await this.carregar();
    } catch (err) {
      showToast(`Não foi possível mover a OS #${id}: ${err.message}`, 'error');
      await this.carregar();
    } finally {
      this.setLoading(false);
    }
  },

  async abrirModal(os = null) {
    const modal = document.getElementById('modal-os');
    const form = document.getElementById('form-os');
    form.reset();
    showFormError('os-form-error', '');

    if (clientesModule.getLista().length === 0) await clientesModule.carregar();
    if (veiculosModule.getLista().length === 0) await veiculosModule.carregar();
    if (servicosModule.getLista().length === 0) await servicosModule.carregar();
    if (pecasModule.getLista().length === 0) await pecasModule.carregar();

    this.popularSelectClientesOS();

    const itensGroup = document.getElementById('os-itens-iniciais-group');
    const pecaFields = document.getElementById('os-peca-fields');
    const usarPecaCheck = document.getElementById('os-usar-peca');

    if (usarPecaCheck) usarPecaCheck.checked = false;
    if (pecaFields) pecaFields.style.display = 'none';

    if (os) {
      document.getElementById('modal-os-title').textContent = `Editar Ordem de Serviço #${os.id}`;
      document.getElementById('os-id').value = os.id;
      document.getElementById('os-cliente-id').value = os.cliente_id || '';
      this.filtrarVeiculosPorCliente(os.cliente_id || '');
      document.getElementById('os-veiculo-id').value = os.veiculo_id;
      document.getElementById('os-status').value = os.status;
      document.getElementById('os-valor').value = os.valor_orcamento;
      document.getElementById('os-descricao').value = os.descricao;
      if (itensGroup) itensGroup.style.display = 'none';
    } else {
      document.getElementById('modal-os-title').textContent = 'Nova Ordem de Serviço';
      document.getElementById('os-id').value = '';
      document.getElementById('os-cliente-id').value = '';
      this.filtrarVeiculosPorCliente('');
      document.getElementById('os-status').value = 'Aguardando';
      document.getElementById('os-valor').value = '0.00';
      document.getElementById('os-peca-qtd').value = 1;
      if (itensGroup) itensGroup.style.display = 'block';
      this.popularSelectServicosEPecasOS();
    }

    modal.classList.add('open');
  },

  popularSelectClientesOS() {
    const select = document.getElementById('os-cliente-id');
    if (!select) return;
    const clientes = clientesModule.getLista();
    select.innerHTML = '<option value="">Todos os Clientes</option>' +
      clientes.map(c => `<option value="${c.id}">${c.nome} (${c.cpf_cnpj})</option>`).join('');
  },

  filtrarVeiculosPorCliente(clienteId = '') {
    const selectVeic = document.getElementById('os-veiculo-id');
    if (!selectVeic) return;
    const veiculos = veiculosModule.getLista();
    const filtrados = clienteId
      ? veiculos.filter(v => String(v.cliente_id) === String(clienteId))
      : veiculos;

    selectVeic.innerHTML = '<option value="">Selecione o veículo...</option>' +
      filtrados.map(v => `<option value="${v.id}">${v.placa} - ${v.marca} ${v.modelo} (${v.cliente_nome})</option>`).join('');
  },

  popularSelectServicosEPecasOS() {
    const selectSrv = document.getElementById('os-servico-id');
    if (selectSrv) {
      const servicos = servicosModule.getLista();
      selectSrv.innerHTML = '<option value="">Nenhum serviço selecionado (opcional)</option>' +
        servicos.map(s => `<option value="${s.id}" data-preco="${s.preco}">${s.nome} — ${formatCurrency(s.preco)}</option>`).join('');
    }

    const selectPeca = document.getElementById('os-peca-id');
    if (selectPeca) {
      const pecas = pecasModule.getLista();
      selectPeca.innerHTML = '<option value="">Selecione a peça...</option>' +
        pecas.map(p => `<option value="${p.id}" data-preco="${p.preco_venda}" ${p.estoque <= 0 ? 'disabled' : ''}>[${p.codigo}] ${p.nome} — ${formatCurrency(p.preco_venda)} (Est: ${p.estoque})</option>`).join('');
    }
  },

  recalcularValorPreviewOS() {
    const id = document.getElementById('os-id').value;
    if (id) return;

    let total = 0;
    const srvSelect = document.getElementById('os-servico-id');
    if (srvSelect && srvSelect.value) {
      const opt = srvSelect.options[srvSelect.selectedIndex];
      total += parseFloat(opt?.dataset?.preco || 0);
    }

    const usarPeca = document.getElementById('os-usar-peca')?.checked;
    const pecaSelect = document.getElementById('os-peca-id');
    const qtd = parseInt(document.getElementById('os-peca-qtd')?.value || '1', 10);
    if (usarPeca && pecaSelect && pecaSelect.value && qtd > 0) {
      const opt = pecaSelect.options[pecaSelect.selectedIndex];
      total += parseFloat(opt?.dataset?.preco || 0) * qtd;
    }

    document.getElementById('os-valor').value = total.toFixed(2);
  },

  fecharModal() {
    document.getElementById('modal-os').classList.remove('open');
  },

  async salvar(event) {
    event.preventDefault();
    showFormError('os-form-error', '');

    const id = document.getElementById('os-id').value;
    const veiculoId = parseInt(document.getElementById('os-veiculo-id').value, 10);
    const status = document.getElementById('os-status').value;
    const valorOrcamento = parseFloat(document.getElementById('os-valor').value);
    const descricao = document.getElementById('os-descricao').value.trim();

    if (!veiculoId) {
      showFormError('os-form-error', 'Selecione um veículo cadastrado.');
      return;
    }
    if (Number.isNaN(valorOrcamento) || valorOrcamento < 0) {
      showFormError('os-form-error', 'Informe um valor de orçamento válido (maior ou igual a 0).');
      return;
    }
    if (descricao.length < 5) {
      showFormError('os-form-error', 'Descreva o serviço com pelo menos 5 caracteres.');
      return;
    }

    const dados = {
      veiculo_id: veiculoId,
      status,
      valor_orcamento: valorOrcamento,
      descricao
    };

    const servicoId = !id ? parseInt(document.getElementById('os-servico-id')?.value || '0', 10) : 0;
    const usarPeca = !id && document.getElementById('os-usar-peca')?.checked;
    const pecaId = usarPeca ? parseInt(document.getElementById('os-peca-id')?.value || '0', 10) : 0;
    const pecaQtd = usarPeca ? parseInt(document.getElementById('os-peca-qtd')?.value || '0', 10) : 0;

    if (usarPeca) {
      if (!pecaId) {
        showFormError('os-form-error', 'Selecione a peça ou desmarque a opção de utilizar peça.');
        return;
      }
      if (Number.isNaN(pecaQtd) || pecaQtd <= 0) {
        showFormError('os-form-error', 'Informe uma quantidade válida para a peça.');
        return;
      }
    }

    const btn = document.getElementById('btn-salvar-os');
    setButtonLoading(btn, true, 'Salvando...');

    try {
      if (id) {
        await api.put(`/ordens-servico/${id}`, dados);
        showToast('Ordem de serviço atualizada com sucesso!', 'success');
      } else {
        const novaOs = await api.post('/ordens-servico', dados);
        if (servicoId) {
          await api.post(`/ordens-servico/${novaOs.id}/itens`, {
            tipo: 'SERVICO',
            servico_id: servicoId,
            quantidade: 1
          });
        }
        if (usarPeca && pecaId) {
          await api.post(`/ordens-servico/${novaOs.id}/itens`, {
            tipo: 'PECA',
            peca_id: pecaId,
            quantidade: pecaQtd
          });
        }
        showToast('Ordem de serviço criada com sucesso!', 'success');
      }
      this.fecharModal();
      await Promise.all([this.carregar(), pecasModule.carregar()]);
    } catch (err) {
      showFormError('os-form-error', err.message);
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  },

  async excluir(id) {
    if (!confirm(`Deseja realmente excluir a OS #${id}?`)) return;

    this.setLoading(true);
    try {
      await api.delete(`/ordens-servico/${id}`);
      showToast('OS removida com sucesso!', 'success');
      await this.carregar();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  async abrirModalItens(osId) {
    const os = ordensLista.find(o => o.id === osId);
    if (!os) return;

    document.getElementById('itens-os-id').value = os.id;
    document.getElementById('modal-itens-os-title').textContent = `Itens da OS #${os.id}`;
    document.getElementById('modal-itens-os-subtitle').textContent = `${os.placa} - ${os.marca} ${os.modelo} (${os.cliente_nome})`;
    document.getElementById('itens-os-total').textContent = formatCurrency(os.valor_orcamento);
    showFormError('itens-os-error', '');

    await Promise.all([pecasModule.carregar(), servicosModule.carregar()]);
    this.atualizarSelectCatalogoItens();
    document.getElementById('modal-itens-os').classList.add('open');
    await this.carregarItensOS(os.id);
  },

  atualizarSelectCatalogoItens() {
    const tipo = document.getElementById('item-tipo')?.value || 'PECA';
    const select = document.getElementById('item-catalogo-id');
    if (!select) return;

    if (tipo === 'PECA') {
      const pecas = pecasModule.getLista();
      select.innerHTML = '<option value="">Selecione a peça...</option>' +
        pecas.map(p => `<option value="${p.id}" ${p.estoque <= 0 ? 'disabled' : ''}>[${p.codigo}] ${p.nome} — ${formatCurrency(p.preco_venda)} (Est: ${p.estoque})</option>`).join('');
    } else {
      const servicos = servicosModule.getLista();
      select.innerHTML = '<option value="">Selecione o serviço...</option>' +
        servicos.map(s => `<option value="${s.id}">${s.nome} — ${formatCurrency(s.preco)}</option>`).join('');
    }
  },

  async carregarItensOS(osId) {
    const tbody = document.getElementById('tbody-itens-os');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty"><i class="fa-solid fa-spinner fa-spin"></i> Carregando itens...</td></tr>';
    }
    try {
      const itens = await api.get(`/ordens-servico/${osId}/itens`);
      if (itens.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="table-empty">Nenhum item adicionado a esta OS.</td></tr>';
        document.getElementById('itens-os-total').textContent = formatCurrency(0);
        return;
      }

      let soma = 0;
      tbody.innerHTML = itens.map(item => {
        soma += Number(item.subtotal);
        const badge = item.tipo === 'PECA'
          ? '<span class="badge badge-manutencao">Peça</span>'
          : '<span class="badge badge-aguardando">Serviço</span>';
        const nome = item.tipo === 'PECA'
          ? `<code>${item.peca_codigo}</code> ${item.peca_nome}`
          : item.servico_nome;

        return `
          <tr>
            <td>${badge}</td>
            <td>${nome}</td>
            <td>${formatCurrency(item.preco_unitario)}</td>
            <td>
              <input type="number" min="1" step="1" value="${item.quantidade}"
                style="width:70px; padding:0.25rem 0.4rem;" class="form-control"
                onchange="window.atualizarQtdItemOS(${osId}, ${item.id}, this.value)">
            </td>
            <td style="color:var(--success); font-weight:700;">${formatCurrency(item.subtotal)}</td>
            <td>
              <button class="btn btn-danger btn-sm" onclick="window.removerItemOS(${osId}, ${item.id})" title="Remover item">
                <i class="fa-solid fa-trash"></i>
              </button>
            </td>
          </tr>
        `;
      }).join('');

      document.getElementById('itens-os-total').textContent = formatCurrency(soma);
    } catch (err) {
      showFormError('itens-os-error', err.message);
    }
  },

  async adicionarItemOS(event) {
    event.preventDefault();
    showFormError('itens-os-error', '');

    const osId = parseInt(document.getElementById('itens-os-id').value, 10);
    const tipo = document.getElementById('item-tipo').value;
    const catalogoId = parseInt(document.getElementById('item-catalogo-id').value, 10);
    const quantidade = parseInt(document.getElementById('item-quantidade').value, 10);

    if (!catalogoId) {
      showFormError('itens-os-error', 'Selecione uma peça ou serviço do catálogo.');
      return;
    }
    if (Number.isNaN(quantidade) || quantidade <= 0) {
      showFormError('itens-os-error', 'Informe uma quantidade válida (maior que zero).');
      return;
    }

    const payload = {
      tipo,
      quantidade,
      ...(tipo === 'PECA' ? { peca_id: catalogoId } : { servico_id: catalogoId })
    };

    const btn = document.getElementById('btn-add-item-os');
    setButtonLoading(btn, true, 'Adicionando...');

    try {
      const res = await api.post(`/ordens-servico/${osId}/itens`, payload);
      document.getElementById('itens-os-total').textContent = formatCurrency(res.valor_orcamento);
      document.getElementById('item-quantidade').value = 1;
      showToast('Item adicionado e orçamento atualizado!', 'success');
      await Promise.all([
        this.carregarItensOS(osId),
        this.carregar(),
        pecasModule.carregar()
      ]);
      this.atualizarSelectCatalogoItens();
    } catch (err) {
      showFormError('itens-os-error', err.message);
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  },

  async atualizarQtdItemOS(osId, itemId, novaQtd) {
    showFormError('itens-os-error', '');
    const quantidade = parseInt(novaQtd, 10);
    if (Number.isNaN(quantidade) || quantidade <= 0) {
      showFormError('itens-os-error', 'Quantidade inválida.');
      await this.carregarItensOS(osId);
      return;
    }
    try {
      const res = await api.put(`/ordens-servico/${osId}/itens/${itemId}`, { quantidade });
      document.getElementById('itens-os-total').textContent = formatCurrency(res.valor_orcamento);
      showToast('Quantidade atualizada!', 'success');
      await Promise.all([this.carregarItensOS(osId), this.carregar(), pecasModule.carregar()]);
      this.atualizarSelectCatalogoItens();
    } catch (err) {
      showFormError('itens-os-error', err.message);
      showToast(err.message, 'error');
      await this.carregarItensOS(osId);
    }
  },

  async removerItemOS(osId, itemId) {
    showFormError('itens-os-error', '');
    try {
      const res = await api.delete(`/ordens-servico/${osId}/itens/${itemId}`);
      document.getElementById('itens-os-total').textContent = formatCurrency(res.valor_orcamento);
      showToast('Item removido e estoque atualizado!', 'success');
      await Promise.all([this.carregarItensOS(osId), this.carregar(), pecasModule.carregar()]);
      this.atualizarSelectCatalogoItens();
    } catch (err) {
      showFormError('itens-os-error', err.message);
      showToast(err.message, 'error');
    }
  },

  init() {
    document.getElementById('btn-nova-os')?.addEventListener('click', () => this.abrirModal());
    document.getElementById('form-os')?.addEventListener('submit', (e) => this.salvar(e));

    document.getElementById('os-cliente-id')?.addEventListener('change', (e) => {
      this.filtrarVeiculosPorCliente(e.target.value);
    });
    document.getElementById('os-veiculo-id')?.addEventListener('change', (e) => {
      const veiculo = veiculosModule.getLista().find(v => String(v.id) === String(e.target.value));
      if (veiculo) {
        document.getElementById('os-cliente-id').value = veiculo.cliente_id;
      }
    });
    document.getElementById('os-servico-id')?.addEventListener('change', () => this.recalcularValorPreviewOS());
    document.getElementById('os-usar-peca')?.addEventListener('change', (e) => {
      const fields = document.getElementById('os-peca-fields');
      if (fields) fields.style.display = e.target.checked ? 'block' : 'none';
      this.recalcularValorPreviewOS();
    });
    document.getElementById('os-peca-id')?.addEventListener('change', () => this.recalcularValorPreviewOS());
    document.getElementById('os-peca-qtd')?.addEventListener('input', () => this.recalcularValorPreviewOS());
    document.getElementById('form-item-os')?.addEventListener('submit', (e) => this.adicionarItemOS(e));
    document.getElementById('item-tipo')?.addEventListener('change', () => this.atualizarSelectCatalogoItens());

    document.getElementById('filtro-os')?.addEventListener('input', () => this.renderizar());
    document.getElementById('filtro-os-status')?.addEventListener('change', () => this.carregar());

    this.setupColumnDropZones();

    window.avancarStatusOS = (id, status) => this.avancarStatus(id, status);
    window.gerenciarItensOS = (id) => this.abrirModalItens(id);
    window.atualizarQtdItemOS = (osId, itemId, qtd) => this.atualizarQtdItemOS(osId, itemId, qtd);
    window.removerItemOS = (osId, itemId) => this.removerItemOS(osId, itemId);
    window.editarOS = (id) => {
      const os = ordensLista.find(o => o.id === id);
      if (os) this.abrirModal(os);
    };
    window.excluirOS = (id) => this.excluir(id);

    this.carregar();
  }
};
