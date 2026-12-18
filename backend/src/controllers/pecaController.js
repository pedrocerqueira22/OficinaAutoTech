import { pecaService } from '../services/pecaService.js';

export const pecaController = {
  async listar(req, res, next) {
    try {
      const pecas = await pecaService.listar();
      res.json(pecas);
    } catch (err) {
      next(err);
    }
  },

  async buscarPorId(req, res, next) {
    try {
      const peca = await pecaService.buscarPorId(req.params.id);
      res.json(peca);
    } catch (err) {
      next(err);
    }
  },

  async criar(req, res, next) {
    try {
      const novaPeca = await pecaService.criar(req.body);
      res.status(201).json(novaPeca);
    } catch (err) {
      next(err);
    }
  },

  async atualizar(req, res, next) {
    try {
      const pecaAtualizada = await pecaService.atualizar(req.params.id, req.body);
      res.json(pecaAtualizada);
    } catch (err) {
      next(err);
    }
  },

  async deletar(req, res, next) {
    try {
      await pecaService.deletar(req.params.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
};
