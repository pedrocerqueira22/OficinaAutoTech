import { itemOsService } from '../services/itemOsService.js';

export const itemOsController = {
  async listar(req, res, next) {
    try {
      const itens = await itemOsService.listarPorOs(req.params.id);
      res.json(itens);
    } catch (err) {
      next(err);
    }
  },

  async adicionar(req, res, next) {
    try {
      const resultado = await itemOsService.adicionarItem(req.params.id, req.body);
      res.status(201).json(resultado);
    } catch (err) {
      next(err);
    }
  },

  async atualizar(req, res, next) {
    try {
      const resultado = await itemOsService.atualizarItem(req.params.id, req.params.itemId, req.body);
      res.json(resultado);
    } catch (err) {
      next(err);
    }
  },

  async remover(req, res, next) {
    try {
      const resultado = await itemOsService.removerItem(req.params.id, req.params.itemId);
      res.json(resultado);
    } catch (err) {
      next(err);
    }
  }
};
