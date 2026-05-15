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

  async listarDeudas(req, res) {
    try {
      const idComunero = req.usuario?.id_comunero;
      if (!idComunero) return res.status(400).json({ ok: false, mensaje: 'No tienes un perfil de comunero asociado' });
      const deudas = await servicioMisCuentas.listarDeudas(idComunero, req.query.estado);
      res.json({ ok: true, datos: deudas });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener deudas' });
    }
  },
};

export default controladorMisCuentas;
