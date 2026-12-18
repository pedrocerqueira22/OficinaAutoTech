import { servicoService } from '../services/servicoService.js';

export const servicoController = {
  async listar(req, res, next) {
    try {
      const servicos = await servicoService.listar();
      res.json(servicos);
    } catch (err) {
      next(err);
    }
  },

  async buscarPorId(req, res, next) {
    try {
      const servico = await servicoService.buscarPorId(req.params.id);
      res.json(servico);
    } catch (err) {
      next(err);
    }
  },

  async criar(req, res, next) {
    try {
      const novoServico = await servicoService.criar(req.body);
      res.status(201).json(novoServico);
    } catch (err) {
      next(err);
    }
  },

  async atualizar(req, res, next) {
    try {
      const servicoAtualizado = await servicoService.atualizar(req.params.id, req.body);
      res.json(servicoAtualizado);
    } catch (err) {
      next(err);
    }
  },

  async deletar(req, res, next) {
    try {
      await servicoService.deletar(req.params.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
};
