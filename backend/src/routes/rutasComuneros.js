import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import controladorComuneros from '../controllers/controladorComuneros.js';

const router = Router();

router.use(auth);

router.get('/sectores', controladorComuneros.listarSectores);
router.get('/roles', verificarRol('administrador', 'presidente'), controladorComuneros.listarRoles);

router.get('/', verificarRol('administrador', 'presidente'), controladorComuneros.listarComuneros);
router.get('/:id', verificarRol('administrador', 'presidente'), controladorComuneros.obtenerComunero);
router.post('/', verificarRol('administrador', 'presidente'), controladorComuneros.crearComunero);
router.put('/:id', verificarRol('administrador', 'presidente'), controladorComuneros.actualizarComunero);
router.patch('/:id/estado', verificarRol('administrador', 'presidente'), controladorComuneros.cambiarEstado);
router.delete('/:id', verificarRol('administrador', 'presidente'), controladorComuneros.eliminarComunero);

export default router;
