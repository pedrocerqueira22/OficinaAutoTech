import { dashboardService } from '../services/dashboardService.js';

export const dashboardController = {
  async obterIndicadores(req, res, next) {
    try {
      const indicadores = await dashboardService.obterIndicadores();
      res.json(indicadores);
    } catch (err) {
      next(err);
    }
  }
};
