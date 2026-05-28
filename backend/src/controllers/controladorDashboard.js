import servicioDashboard from '../services/servicioDashboard.js';

const controladorDashboard = {
  async obtenerDashboard(req, res) {
    try {
      const filtros = { ...req.query, id_comunero: req.usuario?.id_comunero };
      const data = await servicioDashboard.obtenerDashboard(filtros);
      res.json({ ok: true, datos: data });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener dashboard' });
    }
  },

  async obtenerMovimientosRecientes(req, res) {
    try {
      const movimientos = await servicioDashboard.obtenerMovimientosRecientes(req.query, 10);
      res.json({ ok: true, datos: movimientos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener movimientos' });
    }
  },

  async obtenerTendenciaMensual(req, res) {
    try {
      const data = await servicioDashboard.obtenerTendenciaMensual(req.query);
      res.json({ ok: true, datos: data });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener tendencia' });
    }
  },

  async obtenerDistribucionGastos(req, res) {
    try {
      const data = await servicioDashboard.obtenerDistribucion(req.query, 'egreso');
      res.json({ ok: true, datos: data });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener distribución' });
    }
  },

  async obtenerDistribucionIngresos(req, res) {
    try {
      const data = await servicioDashboard.obtenerDistribucion(req.query, 'ingreso');
      res.json({ ok: true, datos: data });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener distribución' });
    }
  },

  async obtenerSectores(req, res) {
    try {
      const data = await servicioDashboard.obtenerSectores();
      res.json({ ok: true, datos: data });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener sectores' });
    }
  },
};

export default controladorDashboard;
