import { Router } from 'express';
import auth from '../middlewares/auth.js';
import controladorMisCuentas from '../controllers/controladorMisCuentas.js';

const router = Router();

router.use(auth);

router.get('/resumen', controladorMisCuentas.obtenerResumen);
router.get('/aportes', controladorMisCuentas.listarAportes);
router.get('/multas', controladorMisCuentas.listarMultas);

export default router;
