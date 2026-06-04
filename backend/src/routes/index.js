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
// Módulo de Comuneros (Sprint 3)
// =============================================================================
import rutasComuneros from './rutasComuneros.js';
import rutasPerfil from './rutasPerfil.js';

router.use('/comuneros', rutasComuneros);
router.use('/perfil', rutasPerfil);

// =============================================================================
// Módulo de Aportes (Sprint 4)
// =============================================================================
import rutasAportes from './rutasAportes.js';

router.use('/aportes', rutasAportes);

// =============================================================================
// Módulo de Multas (Sprint 9)
// =============================================================================
import rutasMultas from './rutasMultas.js';

router.use('/multas', rutasMultas);

// =============================================================================
// Módulo de Movimientos (Sprint 6)
// =============================================================================
import rutasMovimientos from './rutasMovimientos.js';

router.use('/movimientos', rutasMovimientos);

// =============================================================================
// Módulo de Consolidación (unificado aportes + multas)
// =============================================================================
import rutasConsolidacion from './rutasConsolidacion.js';

router.use('/consolidacion', rutasConsolidacion);

// =============================================================================
// Módulo de Administración del Sistema
// =============================================================================
import rutasDirectiva from './rutasDirectiva.js';
import rutasCatalogosAdmin from './rutasCatalogosAdmin.js';

router.use('/directiva', rutasDirectiva);
router.use('/admin-catalogos', rutasCatalogosAdmin);
import rutasParametros from './rutasParametros.js';
router.use('/parametros', rutasParametros);

// =============================================================================
// Módulo de Dashboard
// =============================================================================
import rutasDashboard from './rutasDashboard.js';

router.use('/dashboard', rutasDashboard);

// Endpoints de Periodo de Gestión
import prisma from '../utils/prisma.js';
router.get('/periodo-activo', async (req, res) => {
  try {
    const periodo = await prisma.periodoGestion.findFirst({
      where: { estado: 'activo' },
      select: { id_periodo_gestion: true, anio: true, fecha_inicio: true, fecha_fin: true, estado: true },
    });
    res.json({ ok: true, datos: periodo || null });
  } catch (e) {
    res.status(500).json({ ok: false, mensaje: 'Error al obtener el periodo activo' });
  }
});

router.get('/periodos', async (req, res) => {
  try {
    const periodos = await prisma.periodoGestion.findMany({
      orderBy: { anio: 'desc' },
      select: { id_periodo_gestion: true, anio: true, estado: true, fecha_inicio: true, fecha_fin: true },
    });
    res.json({ ok: true, datos: periodos });
  } catch (e) {
    res.status(500).json({ ok: false, mensaje: 'Error al listar periodos' });
  }
});

// =============================================================================
// Módulo de Mis Cuentas y Notificaciones (Sprint 8)
// =============================================================================
import rutasMisCuentas from './rutasMisCuentas.js';
import rutasNotificaciones from './rutasNotificaciones.js';

router.use('/mis-cuentas', rutasMisCuentas);
router.use('/notificaciones', rutasNotificaciones);

// =============================================================================
// Módulo de Reporte Económico
// =============================================================================
import rutasReporteEconomico from './rutasReporteEconomico.js';

router.use('/reporte-economico', rutasReporteEconomico);

// =============================================================================
// Módulo de Sincronización Offline (Fase 6)
// =============================================================================
import auth from '../middlewares/auth.js';
import rutasSync from './rutasSync.js';

router.use('/sync', auth, rutasSync);

export default router;

