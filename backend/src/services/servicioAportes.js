import prisma from '../utils/prisma.js';

const servicioAportes = {
  async listarTiposAporte() {
    return prisma.tipoAporte.findMany({ orderBy: { nombre_tipo_aporte: 'asc' } });
  },

  async listarMotivos() {
    const motivos = await prisma.motivoAporte.findMany({
      include: {
        tipo_aporte: true,
        usuario_creador: { select: { nombre_usuario: true } },
        excepciones: { include: { comunero: { select: { nombres: true, apellidos: true } } } },
        registros_aporte: {
          select: {
            id_registro_aporte: true,
            tipo_contribucion: true,
            monto: true,
            id_comunero: true,
          },
        },
      },
      orderBy: { fecha_creacion: 'desc' },
    });

    return motivos.map((m) => {
      const pagados = m.registros_aporte.filter((r) => r.tipo_contribucion === 'pago');
      const enDeuda = m.registros_aporte.filter((r) => r.tipo_contribucion === 'deuda');
      const totalMonto = pagados.reduce((sum, r) => sum + Number(r.monto || 0), 0);

      return {
        ...m,
        resumen: {
          total_registros: m.registros_aporte.length,
          pagados: pagados.length,
          en_deuda: enDeuda.length,
          monto_recaudado: totalMonto,
        },
      };
    });
  },

  async obtenerMotivo(id) {
    const motivo = await prisma.motivoAporte.findUnique({
      where: { id_motivo_aporte: parseInt(id) },
      include: {
        tipo_aporte: true,
        usuario_creador: { select: { nombre_usuario: true } },
        excepciones: { include: { comunero: true } },
        registros_aporte: {
          include: { comunero: { include: { sector: true } } },
          orderBy: { fecha_pago: 'desc' },
        },
      },
    });
    if (!motivo) throw new Error('Motivo de aporte no encontrado');
    return motivo;
  },

  async crearMotivo(datos, usuarioId) {
    const { id_tipo_aporte, titulo, descripcion, monto_base, es_voluntario, aplica_por_medidor, exceptuados } = datos;

    if (!id_tipo_aporte || !titulo) {
      throw new Error('Tipo de aporte y título son obligatorios');
    }

    return prisma.$transaction(async (tx) => {
      const motivo = await tx.motivoAporte.create({
        data: {
          id_tipo_aporte: parseInt(id_tipo_aporte),
          titulo: titulo.trim(),
          descripcion: descripcion?.trim() || null,
          monto_base: monto_base ? parseFloat(monto_base) : null,
          es_voluntario: es_voluntario || false,
          aplica_por_medidor: aplica_por_medidor || false,
          creado_por: usuarioId,
        },
      });

      if (exceptuados && exceptuados.length > 0) {
        await tx.excepcionAporte.createMany({
          data: exceptuados.map((idComunero) => ({
            id_motivo_aporte: motivo.id_motivo_aporte,
            id_comunero: parseInt(idComunero),
          })),
        });
      }

      const totalComuneros = await tx.comunero.count({ where: { estado: 'activo' } });
      return { ...motivo, total_excluidos: exceptuados?.length || 0, total_comuneros: totalComuneros };
    });
  },

  async actualizarMotivo(id, datos) {
    const { titulo, descripcion, monto_base, es_voluntario, aplica_por_medidor, estado, exceptuados } = datos;

    const existente = await prisma.motivoAporte.findUnique({ where: { id_motivo_aporte: parseInt(id) } });
    if (!existente) throw new Error('Motivo de aporte no encontrado');

    const tieneRegistros = await prisma.registroAporte.count({
      where: { id_motivo_aporte: parseInt(id) },
    });
    if (tieneRegistros > 0) {
      throw new Error('No se puede modificar un motivo que ya tiene registros de pago');
    }

    const data = {};
    if (titulo !== undefined) data.titulo = titulo.trim();
    if (descripcion !== undefined) data.descripcion = descripcion?.trim() || null;
    if (monto_base !== undefined) data.monto_base = monto_base ? parseFloat(monto_base) : null;
    if (es_voluntario !== undefined) {
      data.es_voluntario = es_voluntario;
    }
    if (aplica_por_medidor !== undefined) data.aplica_por_medidor = aplica_por_medidor;
    if (estado !== undefined) data.estado = estado;

    return prisma.$transaction(async (tx) => {
      const motivo = await tx.motivoAporte.update({
        where: { id_motivo_aporte: parseInt(id) },
        data,
      });

      if (exceptuados !== undefined) {
        await tx.excepcionAporte.deleteMany({ where: { id_motivo_aporte: parseInt(id) } });
        if (exceptuados.length > 0) {
          await tx.excepcionAporte.createMany({
            data: exceptuados.map((idComunero) => ({
              id_motivo_aporte: parseInt(id),
              id_comunero: parseInt(idComunero),
            })),
          });
        }
      }

      return motivo;
    });
  },

  async eliminarMotivo(id) {
    const existente = await prisma.motivoAporte.findUnique({ where: { id_motivo_aporte: parseInt(id) } });
    if (!existente) throw new Error('Motivo de aporte no encontrado');

    const tieneRegistros = await prisma.registroAporte.count({
      where: { id_motivo_aporte: parseInt(id) },
    });
    if (tieneRegistros > 0) {
      throw new Error('No se puede eliminar un motivo que ya tiene registros de pago');
    }

    await prisma.excepcionAporte.deleteMany({ where: { id_motivo_aporte: parseInt(id) } });
    await prisma.motivoAporte.delete({ where: { id_motivo_aporte: parseInt(id) } });
    return { mensaje: 'Motivo de aporte eliminado exitosamente' };
  },

  async listarPendientesPorSector(idSector) {
    const motivos = await prisma.motivoAporte.findMany({
      where: { estado: 'activo' },
      include: {
        tipo_aporte: true,
        excepciones: { select: { id_comunero: true } },
        registros_aporte: { select: { id_comunero: true, tipo_contribucion: true } },
      },
      orderBy: { fecha_creacion: 'desc' },
    });

    const comuneros = await prisma.comunero.findMany({
      where: { estado: 'activo', id_sector: parseInt(idSector) },
      include: { sector: true },
      orderBy: [{ apellidos: 'asc' }, { nombres: 'asc' }],
    });

    return motivos.map((motivo) => {
      const idsExcluidos = new Set(motivo.excepciones.map((e) => e.id_comunero));
      const idsRegistrados = new Set(motivo.registros_aporte.map((r) => r.id_comunero));
      const registradosMap = new Map(motivo.registros_aporte.map((r) => [r.id_comunero, r]));

      const pendientes = comuneros
        .filter((c) => !idsExcluidos.has(c.id_comunero))
        .map((c) => {
          const registro = registradosMap.get(c.id_comunero);
          return {
            id_comunero: c.id_comunero,
            nombres: c.nombres,
            apellidos: c.apellidos,
            cedula: c.cedula,
            sector: c.sector?.nombre_sector,
            cantidad_medidores: c.cantidad_medidores || 1,
            registrado: !!registro,
            tipo_contribucion: registro?.tipo_contribucion || null,
          };
        });

      return {
        id_motivo_aporte: motivo.id_motivo_aporte,
        titulo: motivo.titulo,
        tipo_aporte: motivo.tipo_aporte?.nombre_tipo_aporte,
        monto_base: motivo.monto_base ? Number(motivo.monto_base) : null,
        es_voluntario: motivo.es_voluntario,
        aplica_por_medidor: motivo.aplica_por_medidor,
        pendientes: pendientes.filter((p) => !p.registrado),
        registrados: pendientes.filter((p) => p.registrado),
      };
    });
  },

  async registrarPago(datos, usuarioId) {
    const { id_motivo_aporte, id_comunero, monto, metodo_pago, referencia, origen, tipo_contribucion: tipoContribucion, detalle_contribucion: detalleContribucion } = datos;

    if (!id_motivo_aporte || !id_comunero) {
      throw new Error('Motivo de aporte y comunero son requeridos');
    }

    const existente = await prisma.registroAporte.findUnique({
      where: {
        id_motivo_aporte_id_comunero: {
          id_motivo_aporte: parseInt(id_motivo_aporte),
          id_comunero: parseInt(id_comunero),
        },
      },
    });

    if (existente) {
      throw new Error('Este comunero ya tiene un registro para este motivo de aporte');
    }

    const motivo = await prisma.motivoAporte.findUnique({
      where: { id_motivo_aporte: parseInt(id_motivo_aporte) },
    });
    if (!motivo) throw new Error('Motivo de aporte no encontrado');

    let montoFinal = monto ? parseFloat(monto) : null;
    if (montoFinal === null && motivo.monto_base) {
      const comunero = await prisma.comunero.findUnique({ where: { id_comunero: parseInt(id_comunero) } });
      const factor = motivo.aplica_por_medidor ? (comunero?.cantidad_medidores || 1) : 1;
      montoFinal = Number(motivo.monto_base) * factor;
    }

    return prisma.registroAporte.create({
      data: {
        id_motivo_aporte: parseInt(id_motivo_aporte),
        id_comunero: parseInt(id_comunero),
        monto: montoFinal,
        tipo_contribucion: 'pago',
        detalle_contribucion: detalleContribucion?.trim() || null,
        metodo_pago: metodo_pago || 'efectivo',
        referencia: referencia?.trim() || null,
        origen: origen || 'online',
        registrado_por: usuarioId,
      },
      include: {
        comunero: { include: { sector: true } },
        motivo_aporte: { include: { tipo_aporte: true } },
      },
    });
  },

  async registrarNoPago(datos, usuarioId) {
    const { id_motivo_aporte, id_comunero, motivo, origen } = datos;

    if (!id_motivo_aporte || !id_comunero) {
      throw new Error('Motivo de aporte y comunero son requeridos');
    }

    const existente = await prisma.registroAporte.findUnique({
      where: {
        id_motivo_aporte_id_comunero: {
          id_motivo_aporte: parseInt(id_motivo_aporte),
          id_comunero: parseInt(id_comunero),
        },
      },
    });
    if (existente) throw new Error('Este comunero ya tiene un registro para este motivo');

    const motivoAporte = await prisma.motivoAporte.findUnique({
      where: { id_motivo_aporte: parseInt(id_motivo_aporte) },
    });
    if (!motivoAporte) throw new Error('Motivo de aporte no encontrado');

    if (motivoAporte.es_voluntario) {
      return prisma.registroAporte.create({
        data: {
          id_motivo_aporte: parseInt(id_motivo_aporte),
          id_comunero: parseInt(id_comunero),
          tipo_contribucion: 'exceptuado',
          detalle_contribucion: motivo || 'Saltado por el vocal',
          origen: origen || 'online',
          registrado_por: usuarioId,
        },
      });
    }

    return prisma.$transaction(async (tx) => {
      const comunero = await tx.comunero.findUnique({ where: { id_comunero: parseInt(id_comunero) } });
      const factor = motivoAporte.aplica_por_medidor ? (comunero?.cantidad_medidores || 1) : 1;
      const montoCalculado = motivoAporte.monto_base ? Number(motivoAporte.monto_base) * factor : 0;

      const registro = await tx.registroAporte.create({
        data: {
          id_motivo_aporte: parseInt(id_motivo_aporte),
          id_comunero: parseInt(id_comunero),
          monto: montoCalculado,
          tipo_contribucion: 'deuda',
          detalle_contribucion: motivo || 'No pagado',
          origen: origen || 'online',
          registrado_por: usuarioId,
        },
      });

      let tipoDeuda = await tx.tipoDeuda.findFirst({
        where: { nombre_tipo_deuda: 'Aporte no pagado' },
      });
      if (!tipoDeuda) {
        tipoDeuda = await tx.tipoDeuda.create({
          data: {
            nombre_tipo_deuda: 'Aporte no pagado',
            descripcion: 'Deuda generada por aporte económico no pagado',
          },
        });
      }

      await tx.deuda.create({
        data: {
          id_tipo_deuda: tipoDeuda.id_tipo_deuda,
          id_comunero: parseInt(id_comunero),
          monto_total: montoCalculado,
          motivo: motivo || `Aporte no pagado: ${motivoAporte.titulo}`,
          registrado_por: usuarioId,
        },
      });

      return registro;
    });
  },

  async listarPendientesConsolidar() {
    const registros = await prisma.registroAporte.findMany({
      where: {
        tipo_contribucion: 'pago',
        OR: [
          { notificado: false },
          { notificado: true, id_movimiento: null },
        ],
      },
      include: {
        motivo_aporte: { include: { tipo_aporte: true } },
        comunero: { select: { nombres: true, apellidos: true, cedula: true } },
      },
    });

    const agrupado = {};
    for (const r of registros) {
      const idTipo = r.motivo_aporte.id_tipo_aporte;
      if (!agrupado[idTipo]) {
        agrupado[idTipo] = {
          id_tipo_aporte: idTipo,
          tipo_aporte: r.motivo_aporte.tipo_aporte.nombre_tipo_aporte,
          cantidad: 0,
          monto_total: 0,
          registros: [],
        };
      }
      agrupado[idTipo].cantidad++;
      agrupado[idTipo].monto_total += Number(r.monto || 0);
      agrupado[idTipo].registros.push({
        id_registro_aporte: r.id_registro_aporte,
        comunero: `${r.comunero.nombres} ${r.comunero.apellidos}`,
        monto: Number(r.monto || 0),
        fecha: r.fecha_pago,
        motivo: r.motivo_aporte.titulo,
      });
    }

    return Object.values(agrupado);
  },

  async consolidarAportes(idTipoAporte, usuarioId, observaciones) {
    const pendientes = await prisma.registroAporte.findMany({
      where: {
        tipo_contribucion: 'pago',
        id_movimiento: null,
        motivo_aporte: { id_tipo_aporte: parseInt(idTipoAporte) },
      },
      include: { motivo_aporte: { include: { tipo_aporte: true } } },
    });

    if (pendientes.length === 0) {
      throw new Error('No hay pagos pendientes de consolidar para este tipo de aporte');
    }

    const total = pendientes.reduce((sum, r) => sum + Number(r.monto || 0), 0);
    const nombreTipoAporte = pendientes[0].motivo_aporte?.tipo_aporte?.nombre_tipo_aporte || 'Aporte';

    const periodo = await prisma.periodoGestion.findFirst({
      where: { estado: 'activo' },
    });

    return prisma.$transaction(async (tx) => {
      // Buscar o crear el tipo de movimiento correcto (naturaleza 'I' = Ingreso)
      let tipoMovimiento = await tx.tipoMovimiento.findFirst({
        where: { nombre_tipo_movimiento: `Recaudación de ${nombreTipoAporte}` },
      });
      if (!tipoMovimiento) {
        tipoMovimiento = await tx.tipoMovimiento.findFirst({
          where: { nombre_tipo_movimiento: 'Aportes comunitarios' },
        });
      }
      if (!tipoMovimiento) {
        tipoMovimiento = await tx.tipoMovimiento.create({
          data: {
            nombre_tipo_movimiento: `Recaudación de ${nombreTipoAporte}`,
            naturaleza: 'I',
          },
        });
      }

      const movimiento = await tx.movimiento.create({
        data: {
          id_tipo_movimiento: tipoMovimiento.id_tipo_movimiento,
          monto: total,
          detalle: observaciones || `Consolidación de ${pendientes.length} aportes de ${nombreTipoAporte}`,
          fecha_movimiento: new Date(),
          origen: 'online',
          registrado_por: usuarioId,
          ...(periodo && { id_periodo_gestion: periodo.id_periodo_gestion }),
        },
      });

      await tx.registroAporte.updateMany({
        where: { id_registro_aporte: { in: pendientes.map((r) => r.id_registro_aporte) } },
        data: { id_movimiento: movimiento.id_movimiento, notificado: true },
      });

      return {
        mensaje: `${pendientes.length} aportes consolidados exitosamente`,
        cantidad: pendientes.length,
        monto_total: total,
        movimiento,
      };
    });
  },

  async listarHistorialConsolidaciones() {
    const movimientos = await prisma.movimiento.findMany({
      where: {
        registros_aporte: { some: {} },
      },
      include: {
        registros_aporte: {
          include: {
            comunero: { select: { nombres: true, apellidos: true } },
            motivo_aporte: { include: { tipo_aporte: true } },
          },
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
      cantidad: m.registros_aporte.length,
      registros: m.registros_aporte.map((r) => ({
        comunero: `${r.comunero.nombres} ${r.comunero.apellidos}`,
        monto: Number(r.monto || 0),
        motivo: r.motivo_aporte.titulo,
      })),
    }));
  },
};

export default servicioAportes;
