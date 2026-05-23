import { Router } from 'express';
import auth from '../middlewares/auth.js';
import controladorDashboard from '../controllers/controladorDashboard.js';

const router = Router();

router.use(auth);

router.get('/', controladorDashboard.obtenerDashboard);
router.get('/movimientos-recientes', controladorDashboard.obtenerMovimientosRecientes);
router.get('/tendencia-mensual', controladorDashboard.obtenerTendenciaMensual);
router.get('/distribucion-gastos', controladorDashboard.obtenerDistribucionGastos);
router.get('/distribucion-ingresos', controladorDashboard.obtenerDistribucionIngresos);
router.get('/deudas-por-tipo', controladorDashboard.obtenerDeudasPorTipo);
router.get('/sectores', controladorDashboard.obtenerSectores);

export default router;
