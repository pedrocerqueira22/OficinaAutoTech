import { ordemServicoRepository } from '../repositories/ordemServicoRepository.js';
import { veiculoRepository } from '../repositories/veiculoRepository.js';

const STATUS_VALIDOS = ['Aguardando', 'Em Manutenção', 'Finalizado'];

export const ordemServicoService = {
  async listar(status = null) {
    if (status && !STATUS_VALIDOS.includes(status)) {
      const error = new Error(`Status inválido: ${status}. Valores permitidos: ${STATUS_VALIDOS.join(', ')}`);
      error.statusCode = 400;
      throw error;
    }
    return await ordemServicoRepository.listar(status);
  },

  async buscarPorId(id) {
    const os = await ordemServicoRepository.buscarPorId(id);
    if (!os) {
      const error = new Error(`Ordem de Serviço com ID ${id} não encontrada.`);
      error.statusCode = 404;
      throw error;
    }
    return os;
  },

  async criar(dados) {
    const { veiculo_id, descricao, status = 'Aguardando', valor_orcamento = 0, data_entrada = null } = dados;

    if (!veiculo_id || !descricao) {
      const error = new Error('Campos obrigatórios ausentes: veiculo_id e descricao são requeridos.');
      error.statusCode = 400;
      throw error;
    }

    if (!STATUS_VALIDOS.includes(status)) {
      const error = new Error(`Status inválido: ${status}. Permitidos: ${STATUS_VALIDOS.join(', ')}`);
      error.statusCode = 400;
      throw error;
    }

    if (Number(valor_orcamento) < 0) {
      const error = new Error('O valor do orçamento não pode ser negativo.');
      error.statusCode = 400;
      throw error;
    }

    // Verificar se o veículo existe
    const veiculo = await veiculoRepository.buscarPorId(veiculo_id);
    if (!veiculo) {
      const error = new Error(`Veículo com ID ${veiculo_id} não encontrado.`);
      error.statusCode = 404;
      throw error;
    }

    const dataFinalizacao = status === 'Finalizado' ? new Date() : null;

    return await ordemServicoRepository.criar({
      veiculo_id,
      descricao: descricao.trim(),
      status,
      valor_orcamento: Number(valor_orcamento),
      data_entrada,
      data_finalizacao: dataFinalizacao
    });
  },

  async atualizar(id, dados) {
    const osExistente = await this.buscarPorId(id);
    const { veiculo_id, descricao, status, valor_orcamento } = dados;

    if (!veiculo_id || !descricao || !status) {
      const error = new Error('Campos obrigatórios ausentes: veiculo_id, descricao e status são requeridos.');
      error.statusCode = 400;
      throw error;
    }

    if (!STATUS_VALIDOS.includes(status)) {
      const error = new Error(`Status inválido: ${status}. Permitidos: ${STATUS_VALIDOS.join(', ')}`);
      error.statusCode = 400;
      throw error;
    }

    if (Number(valor_orcamento) < 0) {
      const error = new Error('O valor do orçamento não pode ser negativo.');
      error.statusCode = 400;
      throw error;
    }

    // Validar transição de status se houve mudança
    let dataFinalizacao = osExistente.data_finalizacao;
    if (status !== osExistente.status) {
      this.validarTransicaoStatus(osExistente.status, status);
      dataFinalizacao = status === 'Finalizado' ? new Date() : null;
    }

    return await ordemServicoRepository.atualizar(id, {
      veiculo_id,
      descricao: descricao.trim(),
      status,
      valor_orcamento: Number(valor_orcamento),
      data_finalizacao: dataFinalizacao
    });
  },

  async atualizarStatus(id, novoStatus) {
    if (!STATUS_VALIDOS.includes(novoStatus)) {
      const error = new Error(`Status inválido: ${novoStatus}. Permitidos: ${STATUS_VALIDOS.join(', ')}`);
      error.statusCode = 400;
      throw error;
    }

    const os = await this.buscarPorId(id);

    if (os.status === novoStatus) {
      return os; // Sem alteração necessária
    }

    this.validarTransicaoStatus(os.status, novoStatus);

    // Regra de negócio: ao marcar Finalizado, preencher data_finalizacao. Se voltar, limpar data_finalizacao
    const dataFinalizacao = novoStatus === 'Finalizado' ? new Date() : null;

    return await ordemServicoRepository.atualizarStatus(id, novoStatus, dataFinalizacao);
  },

  async deletar(id) {
    await this.buscarPorId(id);
    return await ordemServicoRepository.deletar(id);
  },

  // Regra de transição de status
  validarTransicaoStatus(statusAtual, novoStatus) {
    // Ordem operacional recomendada: Aguardando -> Em Manutenção -> Finalizado
    // Uma OS Finalizada não deve ser revertida diretamente para Aguardando sem passar por reavaliação
    if (statusAtual === 'Finalizado') {
      const error = new Error(`A Ordem de Serviço já está Finalizada e não pode ter seu status retrocedido diretamente.`);
      error.statusCode = 400;
      throw error;
    }

    if (statusAtual === 'Aguardando' && novoStatus === 'Finalizado') {
      const error = new Error(`Transição direta de 'Aguardando' para 'Finalizado' não é permitida. O veículo deve entrar primeiro 'Em Manutenção'.`);
      error.statusCode = 400;
      throw error;
    }
  }
};
