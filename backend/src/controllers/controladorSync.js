// =============================================================================
// Controlador de Sincronización por Lotes
// =============================================================================

import servicioSync from '../services/servicioSync.js';

const controladorSync = {
  /**
   * POST /api/sync/batch
   * Procesa un lote de operaciones realizadas offline.
   */
  async procesarLote(req, res) {
    try {
      const resultados = await servicioSync.procesarLote(
        req.body,
        req.usuario?.id_usuario
      );

      res.json({
        ok: true,
        resultados,
      });
    } catch (error) {
      res.status(500).json({
        ok: false,
        mensaje: 'Error al procesar la sincronización',
        error: error.message,
      });
    }
  },
};

export default controladorSync;
