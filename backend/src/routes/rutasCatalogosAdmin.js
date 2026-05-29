import { Router } from 'express';
import auth from '../middlewares/auth.js';
import verificarRol from '../middlewares/role.js';
import controladorCatalogosAdmin from '../controllers/controladorCatalogosAdmin.js';

const router = Router();

router.use(auth, verificarRol('administrador'));

router.get('/:tabla', controladorCatalogosAdmin.listar);
router.post('/:tabla', controladorCatalogosAdmin.crear);
router.put('/:tabla/:id', controladorCatalogosAdmin.actualizar);
router.delete('/:tabla/:id', controladorCatalogosAdmin.eliminar);

export default router;
