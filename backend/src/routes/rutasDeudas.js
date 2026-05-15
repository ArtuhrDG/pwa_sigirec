import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import controladorDeudas from '../controllers/controladorDeudas.js';

const router = Router();

router.use(auth);

router.get('/tipos', controladorDeudas.listarTiposDeuda);

router.get('/', verificarRol('administrador', 'presidente', 'vocal', 'secretario'), controladorDeudas.listarDeudas);
router.get('/:id', verificarRol('administrador', 'presidente', 'vocal', 'secretario'), controladorDeudas.obtenerDeuda);
router.post('/', verificarRol('administrador', 'vocal', 'secretario'), controladorDeudas.crearDeuda);
router.post('/masivo', verificarRol('administrador', 'vocal', 'secretario'), controladorDeudas.crearDeudaMasiva);
router.patch('/:id/pagar', verificarRol('administrador', 'vocal', 'secretario'), controladorDeudas.pagarDeuda);
router.post('/pagar-masivo', verificarRol('administrador', 'vocal', 'secretario'), controladorDeudas.pagarDeudasMasivo);

router.get('/consolidar/pendientes', verificarRol('administrador', 'tesorero'), controladorDeudas.listarPendientesConsolidar);
router.post('/consolidar/:idTipoDeuda', verificarRol('administrador', 'tesorero'), controladorDeudas.consolidarPagos);
router.get('/consolidar/historial', verificarRol('administrador', 'tesorero', 'presidente'), controladorDeudas.listarHistorialConsolidaciones);

export default router;
