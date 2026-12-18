import { clienteService } from '../services/clienteService.js';

export const clienteController = {
  async listar(req, res, next) {
    try {
      const clientes = await clienteService.listar();
      res.json(clientes);
    } catch (err) {
      next(err);
    }
  },

  async buscarPorId(req, res, next) {
    try {
      const cliente = await clienteService.buscarPorId(req.params.id);
      res.json(cliente);
    } catch (err) {
      next(err);
    }
  },

  async criar(req, res, next) {
    try {
      const novoCliente = await clienteService.criar(req.body);
      res.status(201).json(novoCliente);
    } catch (err) {
      next(err);
    }
  },

  async atualizar(req, res, next) {
    try {
      const clienteAtualizado = await clienteService.atualizar(req.params.id, req.body);
      res.json(clienteAtualizado);
    } catch (err) {
      next(err);
    }
  },

  async deletar(req, res, next) {
    try {
      await clienteService.deletar(req.params.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
};
