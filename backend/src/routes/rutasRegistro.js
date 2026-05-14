// =============================================================================
// Rutas de Registro - SIGIREC
// =============================================================================

import { Router } from 'express';
import controladorRegistro from '../controllers/controladorRegistro.js';

const router = Router();

// POST /api/registro/verificar-comunero - Verificar cédula (público)
router.post('/verificar-comunero', controladorRegistro.verificarComunero);

// POST /api/registro/registrar - Registrar usuario (público)
router.post('/registrar', controladorRegistro.registrarUsuario);

export default router;
