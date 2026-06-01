// =============================================================================
// Rutas de Sincronización Offline
// =============================================================================

import { Router } from 'express';
import controladorSync from '../controllers/controladorSync.js';

const router = Router();

// POST /api/sync/batch — procesa lote de operaciones offline
router.post('/batch', controladorSync.procesarLote);

export default router;
