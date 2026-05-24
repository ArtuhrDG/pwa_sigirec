import prisma from '../utils/prisma.js';
import servicioDeudas from '../services/servicioDeudas.js';

const obtenerIdInasistencia = async () => {
  const tipo = await prisma.tipoDeuda.findFirst({
    where: { nombre_tipo_deuda: { contains: 'inasistencia', mode: 'insensitive' } },
  });
  return tipo?.id_tipo_deuda || null;
};

const controladorDeudas = {
  async listarTiposDeuda(req, res) {
    try {
      const esSecretario = req.usuario?.cargo === 'secretario';
      if (esSecretario) {
        const idInasistencia = await obtenerIdInasistencia();
        const tipos = idInasistencia
          ? await prisma.tipoDeuda.findMany({ where: { id_tipo_deuda: idInasistencia }, orderBy: { nombre_tipo_deuda: 'asc' } })
          : [];
        return res.json({ ok: true, datos: tipos });
      }
      const tipos = await servicioDeudas.listarTiposDeuda();
      res.json({ ok: true, datos: tipos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener tipos de deuda' });
    }
  },

  async listarDeudas(req, res) {
    try {
      let { estado, id_comunero, busqueda, id_tipo_deuda } = req.query;
      const idSector = req.query.id_sector || req.usuario?.id_sector;
      const esSecretario = req.usuario?.cargo === 'secretario';
      if (esSecretario) {
        const idInasistencia = await obtenerIdInasistencia();
        if (!id_tipo_deuda && idInasistencia) id_tipo_deuda = String(idInasistencia);
      }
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
      const body = { ...req.body };
      const esSecretario = req.usuario?.cargo === 'secretario';
      if (esSecretario) {
        const idInasistencia = await obtenerIdInasistencia();
        if (idInasistencia) body.id_tipo_deuda = idInasistencia;
      }
      const deuda = await servicioDeudas.crearDeuda(body, req.usuario?.id_usuario, req.usuario?.cargo);
      res.status(201).json({ ok: true, mensaje: 'Deuda registrada exitosamente', datos: deuda });
    } catch (error) {
      const status = error.message.includes('obligatorios') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async crearDeudaMasiva(req, res) {
    try {
      const body = { ...req.body };
      const esSecretario = req.usuario?.cargo === 'secretario';
      if (esSecretario) {
        const idInasistencia = await obtenerIdInasistencia();
        if (idInasistencia) body.id_tipo_deuda = idInasistencia;
      }
      const resultado = await servicioDeudas.crearDeudaMasiva(body, req.usuario?.id_usuario, req.usuario?.cargo);
      res.status(201).json({ ok: true, ...resultado });
    } catch (error) {
      res.status(400).json({ ok: false, mensaje: error.message });
    }
  },

  async actualizarDeuda(req, res) {
    try {
      const deuda = await servicioDeudas.actualizarDeuda(req.params.id, req.body);
      res.json({ ok: true, mensaje: 'Deuda actualizada exitosamente', datos: deuda });
    } catch (error) {
      const status = error.message.includes('no encontrada') ? 404 : error.message.includes('deudas pendientes') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async eliminarDeuda(req, res) {
    try {
      const resultado = await servicioDeudas.eliminarDeuda(req.params.id);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      const status = error.message.includes('no encontrada') ? 404 : error.message.includes('deudas pendientes') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async pagarDeuda(req, res) {
    try {
      const deuda = await servicioDeudas.pagarDeuda(req.params.id, req.usuario?.id_usuario, req.usuario?.cargo);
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
      const resultado = await servicioDeudas.pagarDeudasMasivo(ids, req.usuario?.id_usuario, req.usuario?.cargo);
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
