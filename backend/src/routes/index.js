import { Router } from 'express';
import clienteRoutes from './clienteRoutes.js';
import veiculoRoutes from './veiculoRoutes.js';
import ordemServicoRoutes from './ordemServicoRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import dwRoutes from './dwRoutes.js';
import pecaRoutes from './pecaRoutes.js';
import servicoRoutes from './servicoRoutes.js';

const apiRouter = Router();

apiRouter.use('/clientes', clienteRoutes);
apiRouter.use('/veiculos', veiculoRoutes);
apiRouter.use('/ordens-servico', ordemServicoRoutes);
apiRouter.use('/dashboard', dashboardRoutes);
apiRouter.use('/dw', dwRoutes);
apiRouter.use('/pecas', pecaRoutes);
apiRouter.use('/servicos', servicoRoutes);

export default apiRouter;
