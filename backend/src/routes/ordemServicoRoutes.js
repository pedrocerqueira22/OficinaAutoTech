import { Router } from 'express';
import { ordemServicoController } from '../controllers/ordemServicoController.js';
import { itemOsController } from '../controllers/itemOsController.js';

const router = Router();

router.get('/', ordemServicoController.listar);
router.get('/:id', ordemServicoController.buscarPorId);
router.post('/', ordemServicoController.criar);
router.put('/:id', ordemServicoController.atualizar);
router.patch('/:id/status', ordemServicoController.atualizarStatus);
router.delete('/:id', ordemServicoController.deletar);

// Rotas de Itens da Ordem de Serviço
router.get('/:id/itens', itemOsController.listar);
router.post('/:id/itens', itemOsController.adicionar);
router.put('/:id/itens/:itemId', itemOsController.atualizar);
router.delete('/:id/itens/:itemId', itemOsController.remover);

export default router;
