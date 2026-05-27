import prisma from '../utils/prisma.js';

const servicioMultas = {
  async listarTiposMulta() {
    return prisma.t_tipos_multa.findMany({ orderBy: { nombre_tipo_multa: 'asc' } });
  },

  async listarMultas(filtros = {}) {
    const { estado, id_comunero, id_sector, busqueda, id_tipo_multa } = filtros;
    const where = {};

    if (estado) where.estado = estado;
    if (id_comunero) where.id_comunero = parseInt(id_comunero);
    if (id_sector) where.t_comuneros = { id_sector: parseInt(id_sector) };
    if (id_tipo_multa) where.id_tipo_multa = parseInt(id_tipo_multa);
    if (busqueda) {
      where.OR = [
        { motivo: { contains: busqueda, mode: 'insensitive' } },
        { t_comuneros: { nombres: { contains: busqueda, mode: 'insensitive' } } },
        { t_comuneros: { apellidos: { contains: busqueda, mode: 'insensitive' } } },
      ];
    }

    return prisma.t_multas.findMany({
      where,
      include: {
        t_tipos_multa: true,
        t_comuneros: { include: { sector: true } },
        t_usuarios: { select: { nombre_usuario: true } },
      },
      orderBy: { fecha_multa: 'desc' },
    });
  },

  async obtenerMulta(id) {
    const multa = await prisma.t_multas.findUnique({
      where: { id_multa: parseInt(id) },
      include: {
        t_tipos_multa: true,
        t_comuneros: { include: { sector: true } },
        t_usuarios: { select: { nombre_usuario: true } },
      },
    });
    if (!multa) throw new Error('Multa no encontrada');
    return multa;
  },

  async crearMulta(datos, usuarioId, cargoUsuario) {
    const { id_tipo_multa, id_comunero, monto, motivo, fecha_multa } = datos;

    if (parseFloat(monto) <= 0) throw new Error('El monto debe ser mayor a cero');

    // Secretario solo Inasistencia a reuniones
    if (cargoUsuario === 'secretario') {
      const tipoMulta = await prisma.t_tipos_multa.findFirst({
        where: { nombre_tipo_multa: { contains: 'Inasistencia a reuniones', mode: 'insensitive' } },
      });
      if (!tipoMulta || parseInt(id_tipo_multa) !== tipoMulta.id_tipo_multa) {
        throw new Error('El secretario solo puede registrar multas por inasistencia a reuniones');
      }
    }

    const comunero = await prisma.comunero.findUnique({ where: { id_comunero: parseInt(id_comunero) } });
    if (!comunero) throw new Error('Comunero no encontrado');

    return prisma.t_multas.create({
      data: {
        id_tipo_multa: parseInt(id_tipo_multa),
        id_comunero: parseInt(id_comunero),
        monto: parseFloat(monto),
        motivo: motivo?.trim() || null,
        fecha_multa: fecha_multa ? new Date(fecha_multa) : undefined,
        registrado_por: usuarioId,
      },
      include: {
        t_tipos_multa: true,
        t_comuneros: { include: { sector: true } },
      },
    });
  },

  async crearMultaMasivo(datos, usuarioId, cargoUsuario) {
    const { id_tipo_multa, ids_comuneros, monto, motivo, fecha_multa } = datos;

    if (!id_tipo_multa || !ids_comuneros || !ids_comuneros.length || parseFloat(monto) <= 0) {
      throw new Error('Tipo de multa, comuneros y monto mayor a cero son obligatorios');
    }

    // Secretario solo Inasistencia a reuniones
    if (cargoUsuario === 'secretario') {
      const tipoMulta = await prisma.t_tipos_multa.findFirst({
        where: { nombre_tipo_multa: { contains: 'Inasistencia a reuniones', mode: 'insensitive' } },
      });
      if (!tipoMulta || parseInt(id_tipo_multa) !== tipoMulta.id_tipo_multa) {
        throw new Error('El secretario solo puede registrar multas por inasistencia a reuniones');
      }
    }

    const data = [];
    for (const idComunero of ids_comuneros) {
      data.push({
        id_tipo_multa: parseInt(id_tipo_multa),
        id_comunero: parseInt(idComunero),
        monto: parseFloat(monto),
        motivo: motivo?.trim() || null,
        fecha_multa: fecha_multa ? new Date(fecha_multa) : undefined,
        registrado_por: usuarioId,
      });
    }

    const result = await prisma.t_multas.createMany({ data });
    return { mensaje: `${result.count} multas creadas exitosamente`, cantidad: result.count };
  },

  async actualizarMulta(id, datos) {
    const multa = await prisma.t_multas.findUnique({ where: { id_multa: parseInt(id) } });
    if (!multa) throw new Error('Multa no encontrada');
    if (multa.estado !== 'pendiente') throw new Error('Solo se pueden editar multas pendientes');

    const update = {};
    if (datos.monto) update.monto = parseFloat(datos.monto);
    if (datos.motivo !== undefined) update.motivo = datos.motivo?.trim() || null;
    if (datos.fecha_multa) update.fecha_multa = new Date(datos.fecha_multa);
    if (datos.id_tipo_multa) update.id_tipo_multa = parseInt(datos.id_tipo_multa);

    return prisma.t_multas.update({
      where: { id_multa: parseInt(id) },
      data: update,
      include: { t_tipos_multa: true, t_comuneros: { include: { sector: true } } },
    });
  },

  async eliminarMulta(id) {
    const multa = await prisma.t_multas.findUnique({ where: { id_multa: parseInt(id) } });
    if (!multa) throw new Error('Multa no encontrada');
    if (multa.estado !== 'pendiente') throw new Error('Solo se pueden eliminar multas pendientes');

    await prisma.t_multas.delete({ where: { id_multa: parseInt(id) } });
    return { mensaje: 'Multa eliminada exitosamente' };
  },

  async pagarMulta(idMulta, usuarioId, cargoUsuario) {
    const multa = await prisma.t_multas.findUnique({
      where: { id_multa: parseInt(idMulta) },
      include: { t_tipos_multa: true },
    });
    if (!multa) throw new Error('Multa no encontrada');
    if (multa.estado === 'pagado') throw new Error('Esta multa ya está pagada');

    // Secretario solo puede cobrar multas de tipo Inasistencia a reuniones
    if (cargoUsuario === 'secretario' && multa.t_tipos_multa?.nombre_tipo_multa?.toLowerCase() !== 'inasistencia a reuniones') {
      throw new Error('El secretario solo puede cobrar multas por inasistencia a reuniones');
    }

    return prisma.t_multas.update({
      where: { id_multa: parseInt(idMulta) },
      data: { estado: 'pagado' },
      include: {
        t_tipos_multa: true,
        t_comuneros: { include: { sector: true } },
      },
    });
  },

  async pagarMultasMasivo(idsMultas, usuarioId, cargoUsuario) {
    // Secretario: verificar que todas sean de tipo Inasistencia
    if (cargoUsuario === 'secretario') {
      const multas = await prisma.t_multas.findMany({
        where: { id_multa: { in: idsMultas.map(Number) } },
        include: { t_tipos_multa: true },
      });
      const noPermitidas = multas.filter((m) => m.t_tipos_multa?.nombre_tipo_multa?.toLowerCase() !== 'inasistencia a reuniones');
      if (noPermitidas.length > 0) {
        throw new Error('El secretario solo puede cobrar multas por inasistencia a reuniones');
      }
    }

    const result = await prisma.t_multas.updateMany({
      where: { id_multa: { in: idsMultas.map(Number) }, estado: 'pendiente' },
      data: { estado: 'pagado' },
    });
    return { mensaje: `${result.count} multas pagadas exitosamente`, cantidad: result.count };
  },

  async listarPendientesConsolidar() {
    const multas = await prisma.t_multas.findMany({
      where: { estado: 'pagado' },
      include: {
        t_tipos_multa: true,
        t_comuneros: { select: { nombres: true, apellidos: true } },
      },
    });

    const agrupado = {};
    for (const m of multas) {
      const idTipo = m.id_tipo_multa;
      if (!agrupado[idTipo]) {
        agrupado[idTipo] = {
          id_tipo_multa: idTipo,
          tipo: m.t_tipos_multa?.nombre_tipo_multa,
          cantidad: 0,
          monto_total: 0,
          multas: [],
        };
      }
      agrupado[idTipo].cantidad++;
      agrupado[idTipo].monto_total += Number(m.monto);
      agrupado[idTipo].multas.push({
        id_multa: m.id_multa,
        comunero: `${m.t_comuneros?.nombres} ${m.t_comuneros?.apellidos}`,
        monto: Number(m.monto),
      });
    }

    return Object.values(agrupado);
  },

  async consolidarPagos(idTipoMulta, usuarioId, observaciones) {
    const pendientes = await prisma.t_multas.findMany({
      where: { estado: 'pagado', id_tipo_multa: parseInt(idTipoMulta) },
      include: { t_tipos_multa: true },
    });

    if (pendientes.length === 0) {
      throw new Error('No hay pagos de multas pendientes de consolidar para este tipo');
    }

    const total = pendientes.reduce((sum, m) => sum + Number(m.monto), 0);
    const nombreTipo = pendientes[0].t_tipos_multa?.nombre_tipo_multa || 'Multa';

    const periodo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });

    return prisma.$transaction(async (tx) => {
      let tipoMovimiento = await tx.tipoMovimiento.findFirst({
        where: { nombre_tipo_movimiento: { contains: nombreTipo, mode: 'insensitive' } },
      });
      if (!tipoMovimiento) {
        tipoMovimiento = await tx.tipoMovimiento.findFirst({
          where: { nombre_tipo_movimiento: { contains: 'Multas', mode: 'insensitive' } },
        });
      }
      if (!tipoMovimiento) {
        tipoMovimiento = await tx.tipoMovimiento.create({
          data: { nombre_tipo_movimiento: `Recaudación de ${nombreTipo}`, naturaleza: 'I' },
        });
      }

      const movimiento = await tx.movimiento.create({
        data: {
          id_tipo_movimiento: tipoMovimiento.id_tipo_movimiento,
          monto: total,
          detalle: observaciones || `Consolidación de ${pendientes.length} multas pagadas - ${nombreTipo}`,
          fecha_movimiento: new Date(),
          origen: 'online',
          registrado_por: usuarioId,
          ...(periodo && { id_periodo_gestion: periodo.id_periodo_gestion }),
        },
      });

      return {
        mensaje: `${pendientes.length} pagos de multas consolidados exitosamente`,
        cantidad: pendientes.length,
        monto_total: total,
        movimiento,
      };
    });
  },

  async listarHistorialConsolidaciones() {
    const movimientos = await prisma.movimiento.findMany({
      where: { detalle: { contains: 'Consolidación', mode: 'insensitive' }, estado: 'activo' },
      include: {
        tipo_movimiento: { select: { nombre_tipo_movimiento: true } },
        usuario: { select: { nombre_usuario: true } },
      },
      orderBy: { fecha_movimiento: 'desc' },
    });

    return movimientos.map((m) => ({
      id_movimiento: m.id_movimiento,
      fecha: m.fecha_movimiento,
      monto_total: Number(m.monto),
      detalle: m.detalle,
      consolidado_por: m.usuario?.nombre_usuario,
    }));
  },
};

export default servicioMultas;