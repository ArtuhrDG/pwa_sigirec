import { Router } from 'express';
import auth from '../middlewares/auth.js';
import controladorDashboard from '../controllers/controladorDashboard.js';

const router = Router();

router.use(auth);

router.get('/', controladorDashboard.obtenerDashboard);
router.get('/movimientos-recientes', controladorDashboard.obtenerMovimientosRecientes);

export default router;
