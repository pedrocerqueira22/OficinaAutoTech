import { dwRepository } from '../repositories/dwRepository.js';

export const dwService = {
  async executarEtl() {
    return await dwRepository.executarEtl();
  },

  async relatorioOrcamentoPorMes() {
    return await dwRepository.relatorioOrcamentoPorMes();
  },

  async relatorioOsPorStatus() {
    return await dwRepository.relatorioOsPorStatus();
  },

  async relatorioTopClientes() {
    return await dwRepository.relatorioTopClientes();
  },

  async relatorioPecasMaisVendidas() {
    return await dwRepository.relatorioPecasMaisVendidas();
  },

  async relatorioServicosMaisRealizados() {
    return await dwRepository.relatorioServicosMaisRealizados();
  },

  async relatorioFaturamentoMensalPorTipo() {
    return await dwRepository.relatorioFaturamentoMensalPorTipo();
  }
};
