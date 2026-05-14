// =============================================================================
// Router Principal - Índice de Rutas
// =============================================================================

import { Router } from 'express';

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
// Registro de rutas por módulo
// =============================================================================
// Se irán agregando conforme se desarrollen los módulos:
//
// import authRoutes from './auth.routes.js';
// import comuneroRoutes from './comunero.routes.js';
// import aporteRoutes from './aporte.routes.js';
// import deudaRoutes from './deuda.routes.js';
// import movimientoRoutes from './movimiento.routes.js';
// import directivaRoutes from './directiva.routes.js';
// import dashboardRoutes from './dashboard.routes.js';
// import notificacionRoutes from './notificacion.routes.js';
//
// router.use('/auth', authRoutes);
// router.use('/comuneros', comuneroRoutes);
// router.use('/aportes', aporteRoutes);
// router.use('/deudas', deudaRoutes);
// router.use('/movimientos', movimientoRoutes);
// router.use('/directivas', directivaRoutes);
// router.use('/dashboard', dashboardRoutes);
// router.use('/notificaciones', notificacionRoutes);

export default router;
