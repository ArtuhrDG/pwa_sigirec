// =============================================================================
// Rutas de Autenticación - SIGIREC
// =============================================================================

import { Router } from 'express';
import controladorAuth from '../controllers/controladorAuth.js';
import auth from '../middlewares/auth.js';

const router = Router();

// POST /api/auth/login - Iniciar sesión (público)
router.post('/login', controladorAuth.login);

// POST /api/auth/verificar - Verificar token (público)
router.post('/verificar', controladorAuth.verificarToken);

// POST /api/auth/logout - Cerrar sesión (protegido)
router.post('/logout', auth, controladorAuth.logout);

export default router;
