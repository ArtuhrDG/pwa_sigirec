import { Router } from 'express';
import controladorReporteEconomico from '../controllers/controladorReporteEconomico.js';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import verificarCargo from '../middlewares/cargo.js';

const router = Router();

router.get(
  '/',
  auth,
  verificarRol('administrador', 'directivo'),
  verificarCargo('tesorero', 'presidente'),
  controladorReporteEconomico.obtenerReporte
);

export default router;
