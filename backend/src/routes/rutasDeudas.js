import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import verificarCargo from '../middlewares/cargo.js';
import controladorDeudas from '../controllers/controladorDeudas.js';

const router = Router();

router.use(auth);

// Tipos de deuda (todos los directivos pueden consultarlos)
router.get('/tipos', controladorDeudas.listarTiposDeuda);

// Listado y detalle de deudas (vocal, secretario, tesorero, presidente)
router.get('/', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal', 'secretario', 'tesorero'), controladorDeudas.listarDeudas);
router.get('/:id', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal', 'secretario', 'tesorero'), controladorDeudas.obtenerDeuda);

// Crear deudas (vocal, secretario, tesorero)
router.post('/', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario', 'tesorero'), controladorDeudas.crearDeuda);
router.post('/masivo', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario', 'tesorero'), controladorDeudas.crearDeudaMasiva);

// Editar/eliminar deudas pendientes (vocal, tesorero)
router.put('/:id', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'tesorero'), controladorDeudas.actualizarDeuda);
router.delete('/:id', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'tesorero'), controladorDeudas.eliminarDeuda);

// Pagar deudas (vocal, secretario, tesorero)
router.patch('/:id/pagar', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario', 'tesorero'), controladorDeudas.pagarDeuda);
router.post('/pagar-masivo', verificarRol('administrador', 'directivo'), verificarCargo('vocal', 'secretario', 'tesorero'), controladorDeudas.pagarDeudasMasivo);

// Consolidación de deudas (tesorero)
router.get('/consolidar/pendientes', verificarRol('administrador', 'directivo'), verificarCargo('tesorero'), controladorDeudas.listarPendientesConsolidar);
router.post('/consolidar/:idTipoDeuda', verificarRol('administrador', 'directivo'), verificarCargo('tesorero'), controladorDeudas.consolidarPagos);
router.get('/consolidar/historial', verificarRol('administrador', 'directivo'), verificarCargo('tesorero', 'presidente'), controladorDeudas.listarHistorialConsolidaciones);

export default router;
