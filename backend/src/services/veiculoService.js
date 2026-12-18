import { veiculoRepository } from '../repositories/veiculoRepository.js';
import { clienteRepository } from '../repositories/clienteRepository.js';

export const veiculoService = {
  async listar(clienteId = null) {
    return await veiculoRepository.listar(clienteId);
  },

  async buscarPorId(id) {
    const veiculo = await veiculoRepository.buscarPorId(id);
    if (!veiculo) {
      const error = new Error(`Veículo com ID ${id} não encontrado.`);
      error.statusCode = 404;
      throw error;
    }
    return veiculo;
  },

  async criar(dados) {
    const { cliente_id, placa, marca, modelo, ano, cor } = dados;

    if (!cliente_id || !placa || !marca || !modelo || !ano || !cor) {
      const error = new Error('Campos obrigatórios ausentes: cliente_id, placa, marca, modelo, ano e cor são requeridos.');
      error.statusCode = 400;
      throw error;
    }

    // Verificar se o cliente proprietário existe
    const cliente = await clienteRepository.buscarPorId(cliente_id);
    if (!cliente) {
      const error = new Error(`Cliente com ID ${cliente_id} não encontrado.`);
      error.statusCode = 404;
      throw error;
    }

    // Verificar se a placa já existe
    const placaLimpa = placa.trim().toUpperCase();
    const existente = await veiculoRepository.buscarPorPlaca(placaLimpa);
    if (existente) {
      const error = new Error(`Já existe um veículo cadastrado com a placa: ${placaLimpa}`);
      error.statusCode = 409;
      throw error;
    }

    return await veiculoRepository.criar({
      cliente_id,
      placa: placaLimpa,
      marca,
      modelo,
      ano: parseInt(ano, 10),
      cor
    });
  },

  async atualizar(id, dados) {
    const { cliente_id, placa, marca, modelo, ano, cor } = dados;

    if (!cliente_id || !placa || !marca || !modelo || !ano || !cor) {
      const error = new Error('Campos obrigatórios ausentes: cliente_id, placa, marca, modelo, ano e cor são requeridos.');
      error.statusCode = 400;
      throw error;
    }

    await this.buscarPorId(id);

    // Verificar se o cliente proprietário existe
    const cliente = await clienteRepository.buscarPorId(cliente_id);
    if (!cliente) {
      const error = new Error(`Cliente com ID ${cliente_id} não encontrado.`);
      error.statusCode = 404;
      throw error;
    }

    // Verificar se placa já está em uso por outro veículo
    const placaLimpa = placa.trim().toUpperCase();
    const existente = await veiculoRepository.buscarPorPlaca(placaLimpa);
    if (existente && existente.id !== parseInt(id, 10)) {
      const error = new Error(`A placa ${placaLimpa} já está em uso por outro veículo.`);
      error.statusCode = 409;
      throw error;
    }

    return await veiculoRepository.atualizar(id, {
      cliente_id,
      placa: placaLimpa,
      marca,
      modelo,
      ano: parseInt(ano, 10),
      cor
    });
  },

  async deletar(id) {
    await this.buscarPorId(id);

    // Regra: ON DELETE RESTRICT a nível de aplicação
    const totalOS = await veiculoRepository.contarOrdensServicoVinculadas(id);
    if (totalOS > 0) {
      const error = new Error(`Não é possível excluir o veículo: existem ${totalOS} ordem(ns) de serviço vinculada(s).`);
      error.statusCode = 400;
      throw error;
    }

    return await veiculoRepository.deletar(id);
  }
};
