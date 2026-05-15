import { Router } from 'express';
import auth from '../middlewares/auth.js';
import controladorPerfil from '../controllers/controladorPerfil.js';

const router = Router();

router.use(auth);

router.get('/', controladorPerfil.obtenerPerfil);
router.put('/', controladorPerfil.actualizarPerfil);

export default router;
