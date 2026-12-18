import { Router } from 'express';
import { pecaController } from '../controllers/pecaController.js';

const router = Router();

router.get('/', pecaController.listar);
router.get('/:id', pecaController.buscarPorId);
router.post('/', pecaController.criar);
router.put('/:id', pecaController.atualizar);
router.delete('/:id', pecaController.deletar);

export default router;
