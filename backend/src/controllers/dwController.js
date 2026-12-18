import { dwService } from '../services/dwService.js';

export const dwController = {
  async executarEtl(req, res, next) {
    try {
      const resultado = await dwService.executarEtl();
      res.json(resultado);
    } catch (err) {
      next(err);
    }
  },

  async relatorioOrcamentoPorMes(req, res, next) {
    try {
      const dados = await dwService.relatorioOrcamentoPorMes();
      res.json(dados);
    } catch (err) {
      next(err);
    }
  },

  async relatorioOsPorStatus(req, res, next) {
    try {
      const dados = await dwService.relatorioOsPorStatus();
      res.json(dados);
    } catch (err) {
      next(err);
    }
  },

  async relatorioTopClientes(req, res, next) {
    try {
      const dados = await dwService.relatorioTopClientes();
      res.json(dados);
    } catch (err) {
      next(err);
    }
  },

  async relatorioPecasMaisVendidas(req, res, next) {
    try {
      const dados = await dwService.relatorioPecasMaisVendidas();
      res.json(dados);
    } catch (err) {
      next(err);
    }
  },

  async relatorioServicosMaisRealizados(req, res, next) {
    try {
      const dados = await dwService.relatorioServicosMaisRealizados();
      res.json(dados);
    } catch (err) {
      next(err);
    }
  },

  async relatorioFaturamentoMensalPorTipo(req, res, next) {
    try {
      const dados = await dwService.relatorioFaturamentoMensalPorTipo();
      res.json(dados);
    } catch (err) {
      next(err);
    }
  }
};
