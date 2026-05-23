import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import verificarCargo from '../middlewares/cargo.js';
import controladorDeudas from '../controllers/controladorDeudas.js';

const router = Router();

router.use(auth);

router.get('/tipos', controladorDeudas.listarTiposDeuda);

router.get('/', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal', 'secretario'), controladorDeudas.listarDeudas);
router.get('/:id', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal', 'secretario'), controladorDeudas.obtenerDeuda);
router.post('/', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario'), controladorDeudas.crearDeuda);
router.post('/masivo', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario'), controladorDeudas.crearDeudaMasiva);
router.put('/:id', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'tesorero'), controladorDeudas.actualizarDeuda);
router.delete('/:id', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'tesorero'), controladorDeudas.eliminarDeuda);
router.patch('/:id/pagar', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario'), controladorDeudas.pagarDeuda);
router.post('/pagar-masivo', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario'), controladorDeudas.pagarDeudasMasivo);

router.get('/consolidar/pendientes', verificarRol('administrador', 'directivo'), verificarCargo('tesorero'), controladorDeudas.listarPendientesConsolidar);
router.post('/consolidar/:idTipoDeuda', verificarRol('administrador', 'directivo'), verificarCargo('tesorero'), controladorDeudas.consolidarPagos);
router.get('/consolidar/historial', verificarRol('administrador', 'directivo'), verificarCargo('tesorero', 'presidente'), controladorDeudas.listarHistorialConsolidaciones);

export default router;
