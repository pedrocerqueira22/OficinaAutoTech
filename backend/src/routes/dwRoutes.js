import { Router } from 'express';
import { dwController } from '../controllers/dwController.js';

const router = Router();

router.post('/etl', dwController.executarEtl);
router.get('/relatorios/orcamento-mes', dwController.relatorioOrcamentoPorMes);
router.get('/relatorios/os-status', dwController.relatorioOsPorStatus);
router.get('/relatorios/top-clientes', dwController.relatorioTopClientes);
router.get('/relatorios/pecas-mais-vendidas', dwController.relatorioPecasMaisVendidas);
router.get('/relatorios/servicos-mais-realizados', dwController.relatorioServicosMaisRealizados);
router.get('/relatorios/faturamento-mensal-tipo', dwController.relatorioFaturamentoMensalPorTipo);

export default router;
