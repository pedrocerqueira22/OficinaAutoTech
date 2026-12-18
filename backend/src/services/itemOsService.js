import { itemOsRepository } from '../repositories/itemOsRepository.js';
import { ordemServicoRepository } from '../repositories/ordemServicoRepository.js';

export const itemOsService = {
  async listarPorOs(ordemServicoId) {
    const os = await ordemServicoRepository.buscarPorId(ordemServicoId);
    if (!os) {
      const error = new Error(`Ordem de Serviço com ID ${ordemServicoId} não encontrada.`);
      error.statusCode = 404;
      throw error;
    }
    return await itemOsRepository.listarPorOs(ordemServicoId);
  },

  async adicionarItem(ordemServicoId, dados) {
    const { tipo, peca_id = null, servico_id = null, quantidade } = dados;

    if (!tipo || !['PECA', 'SERVICO'].includes(tipo)) {
      const error = new Error("O campo tipo é obrigatório e deve ser 'PECA' ou 'SERVICO'.");
      error.statusCode = 400;
      throw error;
    }

    const qtd = parseInt(quantidade, 10);
    if (!Number.isInteger(qtd) || qtd <= 0) {
      const error = new Error('A quantidade deve ser um número inteiro maior que zero.');
      error.statusCode = 400;
      throw error;
    }

    if (tipo === 'PECA' && (!peca_id || servico_id)) {
      const error = new Error("Para tipo 'PECA', informe apenas peca_id.");
      error.statusCode = 400;
      throw error;
    }

    if (tipo === 'SERVICO' && (!servico_id || peca_id)) {
      const error = new Error("Para tipo 'SERVICO', informe apenas servico_id.");
      error.statusCode = 400;
      throw error;
    }

    return await itemOsRepository.adicionarItem({
      ordem_servico_id: parseInt(ordemServicoId, 10),
      tipo,
      peca_id: peca_id ? parseInt(peca_id, 10) : null,
      servico_id: servico_id ? parseInt(servico_id, 10) : null,
      quantidade: qtd
    });
  },

  async atualizarItem(ordemServicoId, itemId, dados) {
    const qtd = parseInt(dados.quantidade, 10);
    if (!Number.isInteger(qtd) || qtd <= 0) {
      const error = new Error('A quantidade deve ser um número inteiro maior que zero.');
      error.statusCode = 400;
      throw error;
    }

    return await itemOsRepository.atualizarItem(
      parseInt(ordemServicoId, 10),
      parseInt(itemId, 10),
      { quantidade: qtd }
    );
  },

  async removerItem(ordemServicoId, itemId) {
    return await itemOsRepository.removerItem(
      parseInt(ordemServicoId, 10),
      parseInt(itemId, 10)
    );
  }
};
