import { pecaRepository } from '../repositories/pecaRepository.js';

export const pecaService = {
  async listar() {
    return await pecaRepository.listar();
  },

  async buscarPorId(id) {
    const peca = await pecaRepository.buscarPorId(id);
    if (!peca) {
      const error = new Error(`Peça com ID ${id} não encontrada.`);
      error.statusCode = 404;
      throw error;
    }
    return peca;
  },

  async criar(dados) {
    const { nome, codigo, preco_venda, estoque = 0 } = dados;

    if (!nome || !codigo || preco_venda === undefined) {
      const error = new Error('Campos obrigatórios ausentes: nome, codigo e preco_venda são requeridos.');
      error.statusCode = 400;
      throw error;
    }

    if (Number(preco_venda) < 0) {
      const error = new Error('O preço de venda não pode ser negativo.');
      error.statusCode = 400;
      throw error;
    }

    if (!Number.isInteger(Number(estoque)) || Number(estoque) < 0) {
      const error = new Error('O estoque deve ser um número inteiro maior ou igual a zero.');
      error.statusCode = 400;
      throw error;
    }

    const existente = await pecaRepository.buscarPorCodigo(codigo.trim());
    if (existente) {
      const error = new Error(`Já existe uma peça cadastrada com o código: ${codigo.trim().toUpperCase()}`);
      error.statusCode = 409;
      throw error;
    }

    return await pecaRepository.criar({
      nome: nome.trim(),
      codigo: codigo.trim().toUpperCase(),
      preco_venda: Number(preco_venda),
      estoque: parseInt(estoque, 10)
    });
  },

  async atualizar(id, dados) {
    const { nome, codigo, preco_venda, estoque } = dados;

    if (!nome || !codigo || preco_venda === undefined || estoque === undefined) {
      const error = new Error('Campos obrigatórios ausentes: nome, codigo, preco_venda e estoque são requeridos.');
      error.statusCode = 400;
      throw error;
    }

    if (Number(preco_venda) < 0) {
      const error = new Error('O preço de venda não pode ser negativo.');
      error.statusCode = 400;
      throw error;
    }

    if (!Number.isInteger(Number(estoque)) || Number(estoque) < 0) {
      const error = new Error('O estoque deve ser um número inteiro maior ou igual a zero.');
      error.statusCode = 400;
      throw error;
    }

    await this.buscarPorId(id);

    const existente = await pecaRepository.buscarPorCodigo(codigo.trim());
    if (existente && existente.id !== parseInt(id, 10)) {
      const error = new Error(`O código ${codigo.trim().toUpperCase()} já está em uso por outra peça.`);
      error.statusCode = 409;
      throw error;
    }

    return await pecaRepository.atualizar(id, {
      nome: nome.trim(),
      codigo: codigo.trim().toUpperCase(),
      preco_venda: Number(preco_venda),
      estoque: parseInt(estoque, 10)
    });
  },

  async deletar(id) {
    await this.buscarPorId(id);
    const totalItens = await pecaRepository.contarItensVinculados(id);
    if (totalItens > 0) {
      const error = new Error(`Não é possível excluir a peça: existem ${totalItens} item(ns) de OS vinculado(s).`);
      error.statusCode = 400;
      throw error;
    }
    return await pecaRepository.deletar(id);
  }
};
