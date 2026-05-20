import servicioDeudas from '../services/servicioDeudas.js';

const controladorDeudas = {
  async listarTiposDeuda(req, res) {
    try {
      const tipos = await servicioDeudas.listarTiposDeuda();
      res.json({ ok: true, datos: tipos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener tipos de deuda' });
    }
  },

  async listarDeudas(req, res) {
    try {
      const { estado, id_comunero, busqueda, id_tipo_deuda } = req.query;
      const idSector = req.query.id_sector || req.usuario?.id_sector;
      const deudas = await servicioDeudas.listarDeudas({ estado, id_comunero, id_sector: idSector, busqueda, id_tipo_deuda });
      res.json({ ok: true, datos: deudas });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener deudas' });
    }
  },

  async obtenerDeuda(req, res) {
    try {
      const deuda = await servicioDeudas.obtenerDeuda(req.params.id);
      res.json({ ok: true, datos: deuda });
    } catch (error) {
      res.status(error.message === 'Deuda no encontrada' ? 404 : 500).json({ ok: false, mensaje: error.message });
    }
  },

  async crearDeuda(req, res) {
    try {
      const deuda = await servicioDeudas.crearDeuda(req.body, req.usuario?.id_usuario);
      res.status(201).json({ ok: true, mensaje: 'Deuda registrada exitosamente', datos: deuda });
    } catch (error) {
      const status = error.message.includes('obligatorios') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async crearDeudaMasiva(req, res) {
    try {
      const resultado = await servicioDeudas.crearDeudaMasiva(req.body, req.usuario?.id_usuario);
      res.status(201).json({ ok: true, ...resultado });
    } catch (error) {
      res.status(400).json({ ok: false, mensaje: error.message });
    }
  },

  async pagarDeuda(req, res) {
    try {
      const deuda = await servicioDeudas.pagarDeuda(req.params.id, req.usuario?.id_usuario);
      res.json({ ok: true, mensaje: 'Deuda pagada exitosamente', datos: deuda });
    } catch (error) {
      const status = error.message.includes('no encontrada') ? 404 : error.message.includes('ya está pagada') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async pagarDeudasMasivo(req, res) {
    try {
      const { ids } = req.body;
      if (!ids || !ids.length) return res.status(400).json({ ok: false, mensaje: 'Debe proporcionar IDs de deudas' });
      const resultado = await servicioDeudas.pagarDeudasMasivo(ids, req.usuario?.id_usuario);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: error.message });
    }
  },

  async listarPendientesConsolidar(req, res) {
    try {
      const grupos = await servicioDeudas.listarPendientesConsolidar();
      res.json({ ok: true, datos: grupos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener pendientes de consolidación' });
    }
  },

  async consolidarPagos(req, res) {
    try {
      const resultado = await servicioDeudas.consolidarPagosDeudas(req.params.idTipoDeuda, req.usuario?.id_usuario, req.body?.observaciones);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      const status = error.message.includes('No hay pagos') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async listarHistorialConsolidaciones(req, res) {
    try {
      const historial = await servicioDeudas.listarHistorialConsolidaciones();
      res.json({ ok: true, datos: historial });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener historial' });
    }
  },
};

export default controladorDeudas;
