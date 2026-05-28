import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import verificarCargo from '../middlewares/cargo.js';
import controladorAportes from '../controllers/controladorAportes.js';

const router = Router();

router.use(auth);

// Tipos de aporte
router.get('/tipos', controladorAportes.listarTiposAporte);

// Motivos de aporte (Presidente)
router.get('/motivos', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorAportes.listarMotivos);
router.get('/motivos/:id', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorAportes.obtenerMotivo);
router.post('/motivos', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorAportes.crearMotivo);
router.put('/motivos/:id', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorAportes.actualizarMotivo);
router.delete('/motivos/:id', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorAportes.eliminarMotivo);

// Cobro de aportes (Vocal)
router.get('/por-comunero', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal'), controladorAportes.listarPorComunero);
router.get('/pendientes', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal'), controladorAportes.listarPendientes);
router.post('/pagar', verificarRol('administrador', 'directivo'), verificarCargo('vocal'), controladorAportes.registrarPago);
router.post('/exceptuar/:id', verificarRol('administrador', 'directivo'), verificarCargo('vocal'), controladorAportes.exceptuarRegistro);
// Editar/eliminar registros antes de pagar
router.put('/registros/:id', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal'), controladorAportes.editarRegistro);
router.delete('/registros/:id', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal'), controladorAportes.eliminarRegistro);

export default router;
