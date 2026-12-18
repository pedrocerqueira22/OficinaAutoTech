import { servicoRepository } from '../repositories/servicoRepository.js';

export const servicoService = {
  async listar() {
    return await servicoRepository.listar();
  },

  async buscarPorId(id) {
    const servico = await servicoRepository.buscarPorId(id);
    if (!servico) {
      const error = new Error(`Serviço com ID ${id} não encontrado.`);
      error.statusCode = 404;
      throw error;
    }
    return servico;
  },

  async criar(dados) {
    const { nome, descricao = null, preco } = dados;

    if (!nome || preco === undefined) {
      const error = new Error('Campos obrigatórios ausentes: nome e preco são requeridos.');
      error.statusCode = 400;
      throw error;
    }

    if (Number(preco) < 0) {
      const error = new Error('O preço do serviço não pode ser negativo.');
      error.statusCode = 400;
      throw error;
    }

    return await servicoRepository.criar({
      nome: nome.trim(),
      descricao: descricao ? descricao.trim() : null,
      preco: Number(preco)
    });
  },

  async atualizar(id, dados) {
    const { nome, descricao = null, preco } = dados;

    if (!nome || preco === undefined) {
      const error = new Error('Campos obrigatórios ausentes: nome e preco são requeridos.');
      error.statusCode = 400;
      throw error;
    }

    if (Number(preco) < 0) {
      const error = new Error('O preço do serviço não pode ser negativo.');
      error.statusCode = 400;
      throw error;
    }

    await this.buscarPorId(id);

    return await servicoRepository.atualizar(id, {
      nome: nome.trim(),
      descricao: descricao ? descricao.trim() : null,
      preco: Number(preco)
    });
  },

  async deletar(id) {
    await this.buscarPorId(id);
    const totalItens = await servicoRepository.contarItensVinculados(id);
    if (totalItens > 0) {
      const error = new Error(`Não é possível excluir o serviço: existem ${totalItens} item(ns) de OS vinculado(s).`);
      error.statusCode = 400;
      throw error;
    }
    return await servicoRepository.deletar(id);
  }
};
