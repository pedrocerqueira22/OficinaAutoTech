import { Router } from 'express';
import { servicoController } from '../controllers/servicoController.js';

const router = Router();

router.get('/', servicoController.listar);
router.get('/:id', servicoController.buscarPorId);
router.post('/', servicoController.criar);
router.put('/:id', servicoController.atualizar);
router.delete('/:id', servicoController.deletar);

export default router;
