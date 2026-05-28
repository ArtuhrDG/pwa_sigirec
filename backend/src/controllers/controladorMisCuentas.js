import servicioMisCuentas from '../services/servicioMisCuentas.js';

const controladorMisCuentas = {
  async obtenerResumen(req, res) {
    try {
      const idComunero = req.usuario?.id_comunero;
      if (!idComunero) return res.status(400).json({ ok: false, mensaje: 'No tienes un perfil de comunero asociado' });
      const resumen = await servicioMisCuentas.obtenerResumen(idComunero);
      res.json({ ok: true, datos: resumen });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener resumen' });
    }
  },

  async listarAportes(req, res) {
    try {
      const idComunero = req.usuario?.id_comunero;
      if (!idComunero) return res.status(400).json({ ok: false, mensaje: 'No tienes un perfil de comunero asociado' });
      const aportes = await servicioMisCuentas.listarAportes(idComunero, req.query.estado);
      res.json({ ok: true, datos: aportes });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener aportes' });
    }
  },

  async listarMultas(req, res) {
    try {
      const idComunero = req.usuario?.id_comunero;
      if (!idComunero) return res.status(400).json({ ok: false, mensaje: 'No tienes un perfil de comunero asociado' });
      const multas = await servicioMisCuentas.listarMultas(idComunero, req.query.estado);
      res.json({ ok: true, datos: multas });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener multas' });
    }
  },
};

export default controladorMisCuentas;
