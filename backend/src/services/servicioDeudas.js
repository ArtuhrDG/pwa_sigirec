import prisma from '../utils/prisma.js';

const servicioDeudas = {
  async listarTiposDeuda() {
    return prisma.tipoDeuda.findMany({ orderBy: { nombre_tipo_deuda: 'asc' } });
  },

  async listarDeudas(filtros = {}) {
    const { estado, id_comunero, id_sector, busqueda, id_tipo_deuda } = filtros;
    const where = {};

    if (estado) where.estado = estado;
    if (id_comunero) where.id_comunero = parseInt(id_comunero);
    if (id_sector) where.comunero = { id_sector: parseInt(id_sector) };
    if (id_tipo_deuda) where.id_tipo_deuda = parseInt(id_tipo_deuda);
    if (busqueda && busqueda.trim()) {
      where.comunero = {
        ...where.comunero,
        OR: [
          { nombres: { contains: busqueda.trim(), mode: 'insensitive' } },
          { apellidos: { contains: busqueda.trim(), mode: 'insensitive' } },
          { cedula: { contains: busqueda.trim(), mode: 'insensitive' } },
        ],
      };
    }

    return prisma.deuda.findMany({
      where,
      include: {
        tipo_deuda: true,
        comunero: { include: { sector: true } },
        usuario: { select: { nombre_usuario: true } },
      },
      orderBy: { fecha_creacion: 'desc' },
    });
  },

  async obtenerDeuda(id) {
    const deuda = await prisma.deuda.findUnique({
      where: { id_deuda: parseInt(id) },
      include: {
        tipo_deuda: true,
        comunero: { include: { sector: true } },
        usuario: { select: { nombre_usuario: true } },
      },
    });
    if (!deuda) throw new Error('Deuda no encontrada');
    return deuda;
  },

  async crearDeuda(datos, usuarioId, cargoUsuario) {
    const { id_tipo_deuda, id_comunero, monto_total, motivo, fecha_deuda } = datos;

    if (!id_tipo_deuda || !id_comunero || !monto_total) {
      throw new Error('Tipo de deuda, comunero y monto son obligatorios');
    }

    // Validación de rol: secretario solo puede crear deudas de tipo "Inasistencia a reuniones"
    if (cargoUsuario === 'secretario') {
      const tipoDeuda = await prisma.tipoDeuda.findUnique({ where: { id_tipo_deuda: parseInt(id_tipo_deuda) } });
      if (!tipoDeuda || tipoDeuda.nombre_tipo_deuda !== 'Inasistencia a reuniones') {
        throw new Error('El secretario solo puede registrar deudas por inasistencia a reuniones');
      }
    }

    const comunero = await prisma.comunero.findUnique({ where: { id_comunero: parseInt(id_comunero) } });
    if (!comunero) throw new Error('Comunero no encontrado');

    const data = {
      id_tipo_deuda: parseInt(id_tipo_deuda),
      id_comunero: parseInt(id_comunero),
      monto_total: parseFloat(monto_total),
      motivo: motivo?.trim() || null,
      registrado_por: usuarioId,
    };
    if (fecha_deuda) data.fecha_deuda = new Date(fecha_deuda);

    return prisma.deuda.create({ data,
      include: {
        tipo_deuda: true,
        comunero: { include: { sector: true } },
      },
    });
  },

  async crearDeudaMasiva(datos, usuarioId, cargoUsuario) {
    const { id_tipo_deuda, ids_comuneros, monto_total, motivo, fecha_deuda } = datos;

    if (!id_tipo_deuda || !ids_comuneros || !ids_comuneros.length || !monto_total) {
      throw new Error('Tipo de deuda, comuneros y monto son obligatorios');
    }

    // Validación de rol: secretario solo puede crear deudas de tipo "Inasistencia a reuniones"
    if (cargoUsuario === 'secretario') {
      const tipoDeuda = await prisma.tipoDeuda.findUnique({ where: { id_tipo_deuda: parseInt(id_tipo_deuda) } });
      if (!tipoDeuda || tipoDeuda.nombre_tipo_deuda !== 'Inasistencia a reuniones') {
        throw new Error('El secretario solo puede registrar deudas por inasistencia a reuniones');
      }
    }

    const creadas = [];
    for (const idComunero of ids_comuneros) {
      const data = {
        id_tipo_deuda: parseInt(id_tipo_deuda),
        id_comunero: parseInt(idComunero),
        monto_total: parseFloat(monto_total),
        motivo: motivo?.trim() || null,
        registrado_por: usuarioId,
      };
      if (fecha_deuda) data.fecha_deuda = new Date(fecha_deuda);
      const deuda = await prisma.deuda.create({ data,
        include: { comunero: { select: { nombres: true, apellidos: true } } },
      });
      creadas.push(deuda);
    }

    return { mensaje: `${creadas.length} deudas creadas exitosamente`, cantidad: creadas.length };
  },

  async actualizarDeuda(id, datos) {
    const deuda = await prisma.deuda.findUnique({ where: { id_deuda: parseInt(id) } });
    if (!deuda) throw new Error('Deuda no encontrada');
    if (deuda.estado !== 'pendiente') throw new Error('Solo se pueden editar deudas pendientes');

    const update = {};
    if (datos.monto_total) update.monto_total = parseFloat(datos.monto_total);
    if (datos.motivo !== undefined) update.motivo = datos.motivo?.trim() || null;
    if (datos.fecha_deuda) update.fecha_deuda = new Date(datos.fecha_deuda);
    if (datos.id_tipo_deuda) update.id_tipo_deuda = parseInt(datos.id_tipo_deuda);

    return prisma.deuda.update({
      where: { id_deuda: parseInt(id) },
      data: update,
      include: { tipo_deuda: true, comunero: { include: { sector: true } } },
    });
  },

  async eliminarDeuda(id) {
    const deuda = await prisma.deuda.findUnique({ where: { id_deuda: parseInt(id) } });
    if (!deuda) throw new Error('Deuda no encontrada');
    if (deuda.estado !== 'pendiente') throw new Error('Solo se pueden eliminar deudas pendientes');

    await prisma.deuda.delete({ where: { id_deuda: parseInt(id) } });
    return { mensaje: 'Deuda eliminada exitosamente' };
  },

  async pagarDeuda(idDeuda, usuarioId, cargoUsuario) {
    const deuda = await prisma.deuda.findUnique({
      where: { id_deuda: parseInt(idDeuda) },
      include: { tipo_deuda: true },
    });
    if (!deuda) throw new Error('Deuda no encontrada');
    if (deuda.estado === 'pagada') throw new Error('Esta deuda ya está pagada');

    // Secretario solo puede cobrar deudas de tipo "Inasistencia a reuniones"
    if (cargoUsuario === 'secretario' && deuda.tipo_deuda?.nombre_tipo_deuda !== 'Inasistencia a reuniones') {
      throw new Error('El secretario solo puede cobrar deudas por inasistencia a reuniones');
    }

    return prisma.deuda.update({
      where: { id_deuda: parseInt(idDeuda) },
      data: { estado: 'pagada' },
      include: {
        tipo_deuda: true,
        comunero: { include: { sector: true } },
      },
    });
  },

  async pagarDeudasMasivo(idsDeudas, usuarioId, cargoUsuario) {
    // Secretario: verificar que todas las deudas sean de tipo "Inasistencia a reuniones"
    if (cargoUsuario === 'secretario') {
      const deudas = await prisma.deuda.findMany({
        where: { id_deuda: { in: idsDeudas.map(Number) } },
        include: { tipo_deuda: true },
      });
      const noPermitidas = deudas.filter((d) => d.tipo_deuda?.nombre_tipo_deuda !== 'Inasistencia a reuniones');
      if (noPermitidas.length > 0) {
        throw new Error('El secretario solo puede cobrar deudas por inasistencia a reuniones');
      }
    }

    const result = await prisma.deuda.updateMany({
      where: { id_deuda: { in: idsDeudas.map(Number) }, estado: 'pendiente' },
      data: { estado: 'pagada' },
    });
    return { mensaje: `${result.count} deudas pagadas exitosamente`, cantidad: result.count };
  },

  async listarPendientesConsolidar() {
    const deudas = await prisma.deuda.findMany({
      where: { estado: 'pagada', id_movimiento: null },
      include: {
        tipo_deuda: true,
        comunero: { select: { nombres: true, apellidos: true } },
      },
    });

    const agrupado = {};
    for (const d of deudas) {
      const idTipo = d.id_tipo_deuda;
      if (!agrupado[idTipo]) {
        agrupado[idTipo] = {
          id_tipo_deuda: idTipo,
          tipo_deuda: d.tipo_deuda.nombre_tipo_deuda,
          cantidad: 0,
          monto_total: 0,
          deudas: [],
        };
      }
      agrupado[idTipo].cantidad++;
      agrupado[idTipo].monto_total += Number(d.monto_total);
      agrupado[idTipo].deudas.push({
        id_deuda: d.id_deuda,
        comunero: `${d.comunero.nombres} ${d.comunero.apellidos}`,
        monto: Number(d.monto_total),
      });
    }

    return Object.values(agrupado);
  },

  async consolidarPagosDeudas(idTipoDeuda, usuarioId, observaciones) {
    const pendientes = await prisma.deuda.findMany({
      where: { estado: 'pagada', id_movimiento: null, id_tipo_deuda: parseInt(idTipoDeuda) },
      include: { tipo_deuda: true },
    });

    if (pendientes.length === 0) {
      throw new Error('No hay pagos de deudas pendientes de consolidar para este tipo');
    }

    const total = pendientes.reduce((sum, d) => sum + Number(d.monto_total), 0);
    const nombreTipoDeuda = pendientes[0].tipo_deuda?.nombre_tipo_deuda || 'Deuda';

    const periodo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });

    return prisma.$transaction(async (tx) => {
      // Buscar o crear el tipo de movimiento correcto (naturaleza 'I' = Ingreso)
      let tipoMovimiento = await tx.tipoMovimiento.findFirst({
        where: { nombre_tipo_movimiento: `Cobro de ${nombreTipoDeuda}` },
      });
      if (!tipoMovimiento) {
        tipoMovimiento = await tx.tipoMovimiento.findFirst({
          where: { nombre_tipo_movimiento: 'Cobro de deudas' },
        });
      }
      if (!tipoMovimiento) {
        tipoMovimiento = await tx.tipoMovimiento.create({
          data: {
            nombre_tipo_movimiento: `Cobro de ${nombreTipoDeuda}`,
            naturaleza: 'I',
          },
        });
      }

      const movimiento = await tx.movimiento.create({
        data: {
          id_tipo_movimiento: tipoMovimiento.id_tipo_movimiento,
          monto: total,
          detalle: observaciones || `Consolidación de ${pendientes.length} pagos de deudas - ${nombreTipoDeuda}`,
          fecha_movimiento: new Date(),
          origen: 'online',
          registrado_por: usuarioId,
          ...(periodo && { id_periodo_gestion: periodo.id_periodo_gestion }),
        },
      });

      await tx.deuda.updateMany({
        where: { id_deuda: { in: pendientes.map((d) => d.id_deuda) } },
        data: { id_movimiento: movimiento.id_movimiento },
      });

      return {
        mensaje: `${pendientes.length} pagos de deudas consolidados exitosamente`,
        cantidad: pendientes.length,
        monto_total: total,
        movimiento,
      };
    });
  },

  async listarHistorialConsolidaciones() {
    const movimientos = await prisma.movimiento.findMany({
      where: { deudas: { some: {} } },
      include: {
        deudas: {
          include: { comunero: { select: { nombres: true, apellidos: true } } },
        },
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
      cantidad: m.deudas.length,
    }));
  },
};

export default servicioDeudas;
