import { Router } from 'express';
import auth from '../middlewares/auth.js';
import controladorNotificaciones from '../controllers/controladorNotificaciones.js';

const router = Router();

router.use(auth);

router.get('/push/vapid-key', controladorNotificaciones.obtenerVapidKey);
router.get('/', controladorNotificaciones.listar);
router.get('/no-leidas', controladorNotificaciones.contarNoLeidas);
router.patch('/:id/leer', controladorNotificaciones.marcarLeida);
router.post('/leer-todas', controladorNotificaciones.marcarTodasLeidas);
router.post('/push/suscribir', controladorNotificaciones.suscribirPush);
router.post('/push/desuscribir', controladorNotificaciones.desuscribirPush);

export default router;
