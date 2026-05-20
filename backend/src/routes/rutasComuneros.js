import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import verificarCargo from '../middlewares/cargo.js';
import controladorComuneros from '../controllers/controladorComuneros.js';

const router = Router();

router.use(auth);

router.get('/sectores', controladorComuneros.listarSectores);
router.get('/roles', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorComuneros.listarRoles);

router.get('/', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal', 'secretario'), controladorComuneros.listarComuneros);
router.get('/:id', verificarRol('administrador', 'directivo'), verificarCargo('presidente', 'vocal', 'secretario'), controladorComuneros.obtenerComunero);
router.post('/', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorComuneros.crearComunero);
router.put('/:id', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorComuneros.actualizarComunero);
router.patch('/:id/estado', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorComuneros.cambiarEstado);
router.delete('/:id', verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controladorComuneros.eliminarComunero);

export default router;
