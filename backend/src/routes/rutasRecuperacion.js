// =============================================================================
// Rutas de Recuperación de Contraseña - SIGIREC
// =============================================================================

import { Router } from 'express';
import controladorRecuperacion from '../controllers/controladorRecuperacion.js';

const router = Router();

// POST /api/recuperacion/solicitar - Solicitar enlace de recuperación (público)
router.post('/solicitar', controladorRecuperacion.solicitarRecuperacion);

// GET /api/recuperacion/validar/:token - Validar token (público)
router.get('/validar/:token', controladorRecuperacion.validarToken);

// POST /api/recuperacion/restablecer - Restablecer contraseña (público)
router.post('/restablecer', controladorRecuperacion.restablecerContrasena);

export default router;
