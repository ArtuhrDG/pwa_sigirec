import servicioDashboard from '../services/servicioDashboard.js';

const controladorDashboard = {
  async obtenerDashboard(req, res) {
    try {
      const idComunero = req.usuario?.id_comunero;
      const data = await servicioDashboard.obtenerDashboard(idComunero);
      res.json({ ok: true, datos: data });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener dashboard' });
    }
  },

  async obtenerMovimientosRecientes(req, res) {
    try {
      const movimientos = await servicioDashboard.obtenerMovimientosRecientes(10);
      res.json({ ok: true, datos: movimientos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener movimientos' });
    }
  },
};

export default controladorDashboard;
