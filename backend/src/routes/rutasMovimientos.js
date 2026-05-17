import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import verificarCargo from '../middlewares/cargo.js';
import controladorMovimientos from '../controllers/controladorMovimientos.js';

const router = Router();

router.use(auth);

router.get('/tipos', controladorMovimientos.listarTipos);
router.get('/resumen', verificarRol('administrador', 'directivo'), verificarCargo('tesorero', 'presidente'), controladorMovimientos.obtenerResumen);
router.get('/', verificarRol('administrador', 'directivo'), verificarCargo('tesorero', 'presidente'), controladorMovimientos.listarMovimientos);
router.get('/:id', verificarRol('administrador', 'directivo'), verificarCargo('tesorero', 'presidente'), controladorMovimientos.obtenerMovimiento);
router.post('/', verificarRol('administrador', 'directivo'), verificarCargo('tesorero'), controladorMovimientos.crearMovimiento);
router.put('/:id', verificarRol('administrador', 'directivo'), verificarCargo('tesorero'), controladorMovimientos.actualizarMovimiento);
router.delete('/:id', verificarRol('administrador', 'directivo'), verificarCargo('tesorero'), controladorMovimientos.eliminarMovimiento);

export default router;
