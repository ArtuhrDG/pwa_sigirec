import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import verificarCargo from '../middlewares/cargo.js';
import controladorConsolidacion from '../controllers/controladorConsolidacion.js';

const router = Router();

router.use(auth);

router.get('/pendientes', verificarRol('administrador', 'directivo'), verificarCargo('tesorero', 'presidente'), controladorConsolidacion.listarPendientes);
router.post('/multas/:idTipoMulta/:anio', verificarRol('administrador', 'directivo'), verificarCargo('tesorero'), controladorConsolidacion.consolidarMultas);
router.post('/aportes/:idMotivoAporte/:anio', verificarRol('administrador', 'directivo'), verificarCargo('tesorero'), controladorConsolidacion.consolidarAportes);
router.get('/historial', verificarRol('administrador', 'directivo'), verificarCargo('tesorero', 'presidente'), controladorConsolidacion.listarHistorial);

export default router;
