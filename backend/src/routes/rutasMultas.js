import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import verificarCargo from '../middlewares/cargo.js';
import controladorMultas from '../controllers/controladorMultas.js';

const router = Router();

router.use(auth);

router.get('/tipos', controladorMultas.listarTiposMulta);

router.get('/', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal', 'secretario', 'tesorero'), controladorMultas.listarMultas);
router.get('/:id', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal', 'secretario', 'tesorero'), controladorMultas.obtenerMulta);

router.post('/', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario', 'tesorero'), controladorMultas.crearMulta);
router.post('/masivo', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario', 'tesorero'), controladorMultas.crearMultaMasivo);

router.put('/:id', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'tesorero'), controladorMultas.actualizarMulta);
router.delete('/:id', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'tesorero'), controladorMultas.eliminarMulta);

router.patch('/:id/pagar', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario', 'tesorero'), controladorMultas.pagarMulta);
router.post('/pagar-masivo', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario', 'tesorero'), controladorMultas.pagarMultasMasivo);

router.get('/consolidar/pendientes', verificarRol('administrador', 'directivo'), verificarCargo('tesorero'), controladorMultas.listarPendientesConsolidar);
router.post('/consolidar/:idTipoMulta', verificarRol('administrador', 'directivo'), verificarCargo('tesorero'), controladorMultas.consolidarPagos);
router.get('/consolidar/historial', verificarRol('administrador', 'directivo'), verificarCargo('tesorero', 'presidente'), controladorMultas.listarHistorialConsolidaciones);

export default router;