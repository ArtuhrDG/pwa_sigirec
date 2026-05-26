import servicioAportes from '../services/servicioAportes.js';

const controladorAportes = {
  async listarTiposAporte(req, res) {
    try {
      const tipos = await servicioAportes.listarTiposAporte();
      res.json({ ok: true, datos: tipos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener tipos de aporte' });
    }
  },

  async listarMotivos(req, res) {
    try {
      const motivos = await servicioAportes.listarMotivos();
      res.json({ ok: true, datos: motivos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener motivos' });
    }
  },

  async obtenerMotivo(req, res) {
    try {
      const motivo = await servicioAportes.obtenerMotivo(req.params.id);
      res.json({ ok: true, datos: motivo });
    } catch (error) {
      res.status(error.message === 'Motivo de aporte no encontrado' ? 404 : 500).json({ ok: false, mensaje: error.message });
    }
  },

  async crearMotivo(req, res) {
    try {
      const motivo = await servicioAportes.crearMotivo(req.body, req.usuario?.id_usuario);
      res.status(201).json({ ok: true, mensaje: 'Motivo de aporte creado exitosamente', datos: motivo });
    } catch (error) {
      const status = error.message.includes('obligatorios') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async actualizarMotivo(req, res) {
    try {
      const motivo = await servicioAportes.actualizarMotivo(req.params.id, req.body);
      res.json({ ok: true, mensaje: 'Motivo actualizado exitosamente', datos: motivo });
    } catch (error) {
      const status = error.message.includes('no encontrado') ? 404 : error.message.includes('registros de pago') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async eliminarMotivo(req, res) {
    try {
      const resultado = await servicioAportes.eliminarMotivo(req.params.id);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      const status = error.message.includes('no encontrado') ? 404 : error.message.includes('registros de pago') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async listarPendientes(req, res) {
    try {
      const idSector = req.query.id_sector || req.usuario?.id_sector;
      if (!idSector) return res.status(400).json({ ok: false, mensaje: 'Sector requerido' });
      const pendientes = await servicioAportes.listarPendientesPorSector(idSector);
      res.json({ ok: true, datos: pendientes });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener pendientes' });
    }
  },

  async registrarPago(req, res) {
    try {
      const registro = await servicioAportes.registrarPago(req.body, req.usuario?.id_usuario);
      res.status(201).json({ ok: true, mensaje: 'Pago registrado exitosamente', datos: registro });
    } catch (error) {
      const status = error.message.includes('ya tiene un registro') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async exceptuarRegistro(req, res) {
    try {
      const registro = await servicioAportes.exceptuarPago(req.params.id, req.body?.detalle, req.usuario?.id_usuario);
      res.json({ ok: true, mensaje: 'Registro exceptuado exitosamente', datos: registro });
    } catch (error) {
      const status = error.message.includes('no encontrado') ? 404 : 400;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async editarRegistro(req, res) {
    try {
      const registro = await servicioAportes.editarRegistro(req.params.id, req.body);
      res.json({ ok: true, mensaje: 'Registro actualizado exitosamente', datos: registro });
    } catch (error) {
      const status = error.message.includes('no encontrado') ? 404 : 400;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async eliminarRegistro(req, res) {
    try {
      const resultado = await servicioAportes.eliminarRegistro(req.params.id);
      res.json({ ok: true, mensaje: 'Registro eliminado exitosamente', datos: resultado });
    } catch (error) {
      const status = error.message.includes('no encontrado') ? 404 : 400;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async listarPendientesConsolidar(req, res) {
    try {
      const grupos = await servicioAportes.listarPendientesConsolidar();
      res.json({ ok: true, datos: grupos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener pendientes de consolidación' });
    }
  },

  async consolidarAportes(req, res) {
    try {
      const resultado = await servicioAportes.consolidarAportes(req.params.idTipoAporte, req.usuario?.id_usuario, req.body?.observaciones);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      const status = error.message.includes('No hay pagos') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async listarHistorialConsolidaciones(req, res) {
    try {
      const historial = await servicioAportes.listarHistorialConsolidaciones();
      res.json({ ok: true, datos: historial });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener historial' });
    }
  },
};

export default controladorAportes;
