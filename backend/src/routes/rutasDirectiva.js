import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import controladorDirectiva from '../controllers/controladorDirectiva.js';

const router = Router();

router.use(auth);

router.get('/', verificarRol('administrador', 'directivo'), controladorDirectiva.obtenerDirectiva);
router.get('/candidatos-reemplazo', verificarRol('administrador'), controladorDirectiva.listarCandidatosReemplazo);
router.post('/asignar', verificarRol('administrador'), controladorDirectiva.asignarRoles);
router.post('/reemplazar', verificarRol('administrador'), controladorDirectiva.reemplazarMiembro);
router.post('/cerrar-periodo-administrativo', verificarRol('administrador'), controladorDirectiva.cerrarPeriodoAdministrativo);
router.get('/historial', verificarRol('administrador', 'directivo'), controladorDirectiva.listarHistorial);

export default router;
