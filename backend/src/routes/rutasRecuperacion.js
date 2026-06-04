// =============================================================================
// Rutas de Recuperación de Contraseña - SIGIREC
// =============================================================================

import { Router } from 'express';
import controladorRecuperacion from '../controllers/controladorRecuperacion.js';

const router = Router();

// GET /api/recuperacion/obtener-correo/:nombreUsuario - Obtener correo enmascarado (público)
router.get('/obtener-correo/:nombreUsuario', controladorRecuperacion.obtenerCorreoPorUsuario);

// POST /api/recuperacion/solicitar - Solicitar enlace de recuperación por email (público)
router.post('/solicitar', controladorRecuperacion.solicitarRecuperacion);

// POST /api/recuperacion/solicitar-por-usuario - Solicitar por nombre de usuario (público)
router.post('/solicitar-por-usuario', controladorRecuperacion.solicitarPorUsuario);

// POST /api/recuperacion/solicitar-correo-alternativo - Solicitar a correo alternativo (público)
router.post('/solicitar-correo-alternativo', controladorRecuperacion.solicitarCorreoAlternativo);

// GET /api/recuperacion/validar/:token - Validar token (público)
router.get('/validar/:token', controladorRecuperacion.validarToken);

// POST /api/recuperacion/restablecer - Restablecer contraseña (público)
router.post('/restablecer', controladorRecuperacion.restablecerContrasena);

export default router;
