import servicioReporteEconomico from '../services/servicioReporteEconomico.js';

const controladorReporteEconomico = {
  async obtenerReporte(req, res) {
    try {
      const data = await servicioReporteEconomico.obtenerDatosReporte(req.query);
      res.json({ ok: true, datos: data });
    } catch (error) {
      const codigo = error.message.includes('No existe periodo') || error.message.includes('sin consolidar') ? 400 : 500;
      res.status(codigo).json({ ok: false, mensaje: error.message });
    }
  },
};

export default controladorReporteEconomico;
