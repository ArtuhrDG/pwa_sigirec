// =============================================================================
// Router Principal - Índice de Rutas
// =============================================================================

import { Router } from 'express';
import rutasAuth from './rutasAuth.js';
import rutasRegistro from './rutasRegistro.js';
import rutasRecuperacion from './rutasRecuperacion.js';

const router = Router();

// Ruta de verificación de salud del API
router.get('/health', (req, res) => {
  res.json({
    ok: true,
    mensaje: 'SIGIREC API funcionando correctamente.',
    timestamp: new Date().toISOString(),
  });
});

// =============================================================================
// Módulo de Autenticación (Sprint 2)
// =============================================================================

router.use('/auth', rutasAuth);
router.use('/registro', rutasRegistro);
router.use('/recuperacion', rutasRecuperacion);

// =============================================================================
// Módulos siguientes (se agregarán en sprints posteriores)
// =============================================================================
// router.use('/comuneros', rutasComuneros);
// router.use('/aportes', rutasAportes);
// router.use('/deudas', rutasDeudas);
// router.use('/movimientos', rutasMovimientos);
// router.use('/directivas', rutasDirectivas);
// router.use('/dashboard', rutasDashboard);
// router.use('/notificaciones', rutasNotificaciones);

export default router;
