import { ordemServicoService } from '../services/ordemServicoService.js';

export const ordemServicoController = {
  async listar(req, res, next) {
    try {
      const status = req.query.status || null;
      const ordens = await ordemServicoService.listar(status);
      res.json(ordens);
    } catch (err) {
      next(err);
    }
  },

  async buscarPorId(req, res, next) {
    try {
      const os = await ordemServicoService.buscarPorId(req.params.id);
      res.json(os);
    } catch (err) {
      next(err);
    }
  },

  async criar(req, res, next) {
    try {
      const novaOS = await ordemServicoService.criar(req.body);
      res.status(201).json(novaOS);
    } catch (err) {
      next(err);
    }
  },

  async atualizar(req, res, next) {
    try {
      const osAtualizada = await ordemServicoService.atualizar(req.params.id, req.body);
      res.json(osAtualizada);
    } catch (err) {
      next(err);
    }
  },

  async atualizarStatus(req, res, next) {
    try {
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ erro: 'O campo status é obrigatório no payload.' });
      }
      const osAtualizada = await ordemServicoService.atualizarStatus(req.params.id, status);
      res.json(osAtualizada);
    } catch (err) {
      next(err);
    }
  },

  async deletar(req, res, next) {
    try {
      await ordemServicoService.deletar(req.params.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
};
