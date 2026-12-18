import { dashboardRepository } from '../repositories/dashboardRepository.js';

export const dashboardService = {
  async obterIndicadores() {
    return await dashboardRepository.obterIndicadores();
  }
};
