import servicioConsolidacion from '../services/servicioConsolidacion.js';

const controladorConsolidacion = {
  async listarPendientes(req, res) {
    try {
      const datos = await servicioConsolidacion.listarPendientes();
      res.json({ ok: true, datos });
    } catch (err) {
      console.error('Error listar pendientes consolidación:', err);
      res.status(500).json({ ok: false, mensaje: err.message });
    }
  },

  async consolidarMultas(req, res) {
    try {
      const { idTipoMulta, anio } = req.params;
      const resultado = await servicioConsolidacion.consolidarMultas(idTipoMulta, anio, req.usuarioId);
      res.json({ ok: true, ...resultado });
    } catch (err) {
      res.status(400).json({ ok: false, mensaje: err.message });
    }
  },

  async consolidarAportes(req, res) {
    try {
      const { idMotivoAporte, anio } = req.params;
      const resultado = await servicioConsolidacion.consolidarAportes(idMotivoAporte, anio, req.usuarioId);
      res.json({ ok: true, ...resultado });
    } catch (err) {
      res.status(400).json({ ok: false, mensaje: err.message });
    }
  },

  async listarHistorial(req, res) {
    try {
      const datos = await servicioConsolidacion.listarHistorial();
      res.json({ ok: true, datos });
    } catch (err) {
      res.status(500).json({ ok: false, mensaje: err.message });
    }
  },
};

export default controladorConsolidacion;
