import { veiculoService } from '../services/veiculoService.js';

export const veiculoController = {
  async listar(req, res, next) {
    try {
      const clienteId = req.query.clienteId ? parseInt(req.query.clienteId, 10) : null;
      const veiculos = await veiculoService.listar(clienteId);
      res.json(veiculos);
    } catch (err) {
      next(err);
    }
  },

  async buscarPorId(req, res, next) {
    try {
      const veiculo = await veiculoService.buscarPorId(req.params.id);
      res.json(veiculo);
    } catch (err) {
      next(err);
    }
  },

  async criar(req, res, next) {
    try {
      const novoVeiculo = await veiculoService.criar(req.body);
      res.status(201).json(novoVeiculo);
    } catch (err) {
      next(err);
    }
  },

  async atualizar(req, res, next) {
    try {
      const veiculoAtualizado = await veiculoService.atualizar(req.params.id, req.body);
      res.json(veiculoAtualizado);
    } catch (err) {
      next(err);
    }
  },

  async deletar(req, res, next) {
    try {
      await veiculoService.deletar(req.params.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
};
