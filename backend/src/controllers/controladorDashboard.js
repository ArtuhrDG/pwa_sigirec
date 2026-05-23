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
      const data = await servicioDashboard.obtenerDistribucion(req.query, 'E');
      res.json({ ok: true, datos: data });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener distribución' });
    }
  },

  async obtenerDistribucionIngresos(req, res) {
    try {
      const data = await servicioDashboard.obtenerDistribucion(req.query, 'I');
      res.json({ ok: true, datos: data });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener distribución' });
    }
  },

  async obtenerDeudasPorTipo(req, res) {
    try {
      const data = await servicioDashboard.obtenerDeudasPorTipo();
      res.json({ ok: true, datos: data });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener deudas' });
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
