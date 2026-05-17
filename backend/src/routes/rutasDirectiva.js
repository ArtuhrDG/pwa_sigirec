import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import verificarCargo from '../middlewares/cargo.js';
import controladorDirectiva from '../controllers/controladorDirectiva.js';

const router = Router();

router.use(auth);

router.get('/', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorDirectiva.obtenerDirectiva);
router.get('/candidatos', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorDirectiva.listarCandidatos);
router.post('/asignar', verificarRol('administrador'), controladorDirectiva.asignarRoles);
router.post('/reemplazar', verificarRol('administrador'), controladorDirectiva.reemplazarMiembro);
router.post('/cambio-completo', verificarRol('administrador'), controladorDirectiva.cambioCompleto);
router.post('/cerrar-periodo', verificarRol('administrador'), controladorDirectiva.cerrarPeriodo);
router.get('/historial', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorDirectiva.listarHistorial);

export default router;
