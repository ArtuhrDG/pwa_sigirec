import prisma from '../utils/prisma.js';
import servicioMultas from '../services/servicioMultas.js';

const obtenerIdInasistenciaReuniones = async () => {
  const tipo = await prisma.t_tipos_multa.findFirst({
    where: { nombre_tipo_multa: { contains: 'inasistencia a reuniones', mode: 'insensitive' } },
  });
  return tipo?.id_tipo_multa || null;
};

const controladorMultas = {
  async listarTiposMulta(req, res) {
    try {
      const esSecretario = req.usuario?.cargo === 'secretario';
      if (esSecretario) {
        const idInasistencia = await obtenerIdInasistenciaReuniones();
        const tipos = idInasistencia
          ? await prisma.t_tipos_multa.findMany({ where: { id_tipo_multa: idInasistencia }, orderBy: { nombre_tipo_multa: 'asc' } })
          : [];
        return res.json({ ok: true, datos: tipos });
      }
      const tipos = await servicioMultas.listarTiposMulta();
      res.json({ ok: true, datos: tipos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener tipos de multa' });
    }
  },

  async listarMultas(req, res) {
    try {
      let { estado, id_comunero, busqueda, id_tipo_multa } = req.query;
      let idSector = req.query.id_sector || req.usuario?.id_sector;
      const esSecretario = req.usuario?.cargo === 'secretario';
      if (esSecretario) {
        const idInasistencia = await obtenerIdInasistenciaReuniones();
        if (idInasistencia) {
          id_tipo_multa = String(idInasistencia);
        } else {
          return res.json({ ok: true, datos: [] });
        }
        idSector = undefined;
      }
      const multas = await servicioMultas.listarMultas({ estado, id_comunero, id_sector: idSector, busqueda, id_tipo_multa });
      res.json({ ok: true, datos: multas });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener multas' });
    }
  },

  async obtenerMulta(req, res) {
    try {
      const multa = await servicioMultas.obtenerMulta(req.params.id);
      res.json({ ok: true, datos: multa });
    } catch (error) {
      res.status(error.message === 'Multa no encontrada' ? 404 : 500).json({ ok: false, mensaje: error.message });
    }
  },

  async crearMulta(req, res) {
    try {
      const body = { ...req.body };
      const esSecretario = req.usuario?.cargo === 'secretario';
      if (esSecretario) {
        const idInasistencia = await obtenerIdInasistenciaReuniones();
        if (idInasistencia) body.id_tipo_multa = idInasistencia;
      }
      const multa = await servicioMultas.crearMulta(body, req.usuario?.id_usuario, req.usuario?.cargo);
      res.status(201).json({ ok: true, mensaje: 'Multa registrada exitosamente', datos: multa });
    } catch (error) {
      const status = error.message.includes('obligatorios') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async crearMultaMasivo(req, res) {
    try {
      const body = { ...req.body };
      const esSecretario = req.usuario?.cargo === 'secretario';
      if (esSecretario) {
        const idInasistencia = await obtenerIdInasistenciaReuniones();
        if (idInasistencia) body.id_tipo_multa = idInasistencia;
      }
      const resultado = await servicioMultas.crearMultaMasivo(body, req.usuario?.id_usuario, req.usuario?.cargo);
      res.status(201).json({ ok: true, ...resultado });
    } catch (error) {
      res.status(400).json({ ok: false, mensaje: error.message });
    }
  },

  async actualizarMulta(req, res) {
    try {
      const multa = await servicioMultas.actualizarMulta(req.params.id, req.body);
      res.json({ ok: true, mensaje: 'Multa actualizada exitosamente', datos: multa });
    } catch (error) {
      const status = error.message.includes('no encontrada') ? 404 : error.message.includes('multas pendientes') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async eliminarMulta(req, res) {
    try {
      const resultado = await servicioMultas.eliminarMulta(req.params.id);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      const status = error.message.includes('no encontrada') ? 404 : error.message.includes('multas pendientes') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async pagarMulta(req, res) {
    try {
      const multa = await servicioMultas.pagarMulta(req.params.id, req.usuario?.id_usuario, req.usuario?.cargo);
      res.json({ ok: true, mensaje: 'Multa pagada exitosamente', datos: multa });
    } catch (error) {
      const status = error.message.includes('no encontrada') ? 404 : error.message.includes('ya está pagada') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async pagarMultasMasivo(req, res) {
    try {
      const { ids } = req.body;
      if (!ids || !ids.length) return res.status(400).json({ ok: false, mensaje: 'Debe proporcionar IDs de multas' });
      const resultado = await servicioMultas.pagarMultasMasivo(ids, req.usuario?.id_usuario, req.usuario?.cargo);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: error.message });
    }
  },

  async listarPendientesConsolidar(req, res) {
    try {
      const grupos = await servicioMultas.listarPendientesConsolidar();
      res.json({ ok: true, datos: grupos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener pendientes de consolidación' });
    }
  },

  async consolidarPagos(req, res) {
    try {
      const resultado = await servicioMultas.consolidarPagos(req.params.idTipoMulta, req.usuario?.id_usuario, req.body?.observaciones);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      const status = error.message.includes('No hay pagos') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async listarHistorialConsolidaciones(req, res) {
    try {
      const historial = await servicioMultas.listarHistorialConsolidaciones();
      res.json({ ok: true, datos: historial });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener historial' });
    }
  },
};

export default controladorMultas;