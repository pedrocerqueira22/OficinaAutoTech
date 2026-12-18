import { clienteRepository } from '../repositories/clienteRepository.js';

export const clienteService = {
  async listar() {
    return await clienteRepository.listar();
  },

  async buscarPorId(id) {
    const cliente = await clienteRepository.buscarPorId(id);
    if (!cliente) {
      const error = new Error(`Cliente com ID ${id} não encontrado.`);
      error.statusCode = 404;
      throw error;
    }
    return cliente;
  },

  async criar(dados) {
    const { nome, cpf_cnpj, telefone, email } = dados;

    if (!nome || !cpf_cnpj || !telefone) {
      const error = new Error('Campos obrigatórios ausentes: nome, cpf_cnpj e telefone são requeridos.');
      error.statusCode = 400;
      throw error;
    }

    // Verificar unicidade de CPF/CNPJ
    const existente = await clienteRepository.buscarPorCpfCnpj(cpf_cnpj.trim());
    if (existente) {
      const error = new Error(`Já existe um cliente cadastrado com o CPF/CNPJ: ${cpf_cnpj}`);
      error.statusCode = 409;
      throw error;
    }

    return await clienteRepository.criar({
      nome: nome.trim(),
      cpf_cnpj: cpf_cnpj.trim(),
      telefone: telefone.trim(),
      email: email ? email.trim() : null
    });
  },

  async atualizar(id, dados) {
    const { nome, cpf_cnpj, telefone, email } = dados;

    if (!nome || !cpf_cnpj || !telefone) {
      const error = new Error('Campos obrigatórios ausentes: nome, cpf_cnpj e telefone são requeridos.');
      error.statusCode = 400;
      throw error;
    }

    // Checar se cliente existe
    await this.buscarPorId(id);

    // Checar duplicidade de CPF/CNPJ com outro cliente
    const existente = await clienteRepository.buscarPorCpfCnpj(cpf_cnpj.trim());
    if (existente && existente.id !== parseInt(id, 10)) {
      const error = new Error(`O CPF/CNPJ ${cpf_cnpj} já está em uso por outro cliente.`);
      error.statusCode = 409;
      throw error;
    }

    return await clienteRepository.atualizar(id, {
      nome: nome.trim(),
      cpf_cnpj: cpf_cnpj.trim(),
      telefone: telefone.trim(),
      email: email ? email.trim() : null
    });
  },

  async deletar(id) {
    await this.buscarPorId(id);

    // Regra: ON DELETE RESTRICT a nível de aplicação para mensagem amigável
    const totalVeiculos = await clienteRepository.contarVeiculosVinculados(id);
    if (totalVeiculos > 0) {
      const error = new Error(`Não é possível excluir o cliente: existem ${totalVeiculos} veículo(s) vinculado(s).`);
      error.statusCode = 400;
      throw error;
    }

    return await clienteRepository.deletar(id);
  }
};
