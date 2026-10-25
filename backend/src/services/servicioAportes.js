import prisma from '../utils/prisma.js';
import notificaciones from './servicioNotificaciones.js';

const servicioAportes = {
  async listarTiposAporte() {
    return prisma.tipoAporte.findMany({ orderBy: { nombre_tipo_aporte: 'asc' } });
  },

async listarMotivos() {
    const motivos = await prisma.motivoAporte.findMany({
      include: {
        tipo_aporte: true,
        usuario_creador: { select: { nombre_usuario: true } },
        registros_aporte: {
          select: {
            id_registro_aporte: true,
            id_comunero: true,
            estado: true,
            monto: true,
          },
        },
      },
      orderBy: { fecha_creacion: 'desc' },
    });

    // Agrupar por estado para el resumen
    return motivos.map((m) => {
      const pagados = m.registros_aporte.filter((r) => r.estado === 'pagado');
      const pendientes = m.registros_aporte.filter((r) => r.estado === 'pendiente');
      const exceptuados = m.registros_aporte.filter((r) => r.estado === 'exceptuado');
      const totalMonto = pagados.reduce((sum, r) => sum + Number(r.monto || 0), 0);

      return {
        ...m,
        exceptuados: exceptuados.map((e) => ({ id_comunero: e.id_comunero })),
        resumen: {
          total_registros: m.registros_aporte.length,
          pagados: pagados.length,
          pendientes: pendientes.length,
          exceptuados: exceptuados.length,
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
        registros_aporte: {
          include: { comunero: { include: { sector: true } } },
          orderBy: { fecha_registro: 'desc' },
        },
      },
    });
    if (!motivo) throw new Error('Motivo de aporte no encontrado');
    return motivo;
  },

  async crearMotivo(datos, usuarioId) {
    const { id_tipo_aporte, descripcion, monto_base, es_voluntario, aplica_por_medidor, exceptuados } = datos;

    if (!id_tipo_aporte || !descripcion) {
      throw new Error('Tipo de aporte y descripción son obligatorios');
    }

    return prisma.$transaction(async (tx) => {
      const motivo = await tx.motivoAporte.create({
        data: {
          id_tipo_aporte: parseInt(id_tipo_aporte),
          descripcion: descripcion?.trim(),
          monto_base: monto_base ? parseFloat(monto_base) : null,
          es_voluntario: es_voluntario || false,
          aplica_por_medidor: aplica_por_medidor || false,
          creado_por: usuarioId,
        },
      });

      // Crear registros según el tipo de aporte:
      // - aplica_por_medidor=true: incluye activos, jubilados y ausentes (todos usan el servicio de agua)
      // - aplica_por_medidor=false: solo comuneros activos
      const estadosIncluidos = aplica_por_medidor
        ? ['activo', 'jubilado', 'ausente']
        : ['activo'];

      const comuneros = await tx.comunero.findMany({
        where: { estado: { in: estadosIncluidos } },
      });

      const idsExcluidos = new Set((exceptuados || []).map((id) => parseInt(id)));

      const registrosData = comuneros.map((c) => ({
        id_motivo_aporte: motivo.id_motivo_aporte,
        id_comunero: c.id_comunero,
        estado: idsExcluidos.has(c.id_comunero) ? 'exceptuado' : 'pendiente',
      }));

      if (registrosData.length > 0) {
        await tx.registroAporte.createMany({ data: registrosData });
      }

      const totalComuneros = await tx.comunero.count({ where: { estado: { in: estadosIncluidos } } });
      return { motivo, comunerosAfectados: comuneros.filter(c => !idsExcluidos.has(c.id_comunero)) };
    }).then(async ({ motivo, comunerosAfectados }) => {
      const montoTexto = monto_base ? ` $${parseFloat(monto_base).toFixed(2)}` : '';
      const descText = descripcion?.trim() || 'Nuevo aporte';

      // Notificar a vocales
      const vocales = await prisma.directiva.findMany({
        where: { activo: true, cargo: 'vocal' },
      });
      for (const vocal of vocales) {
        notificaciones.crearYNotificar({
          id_usuario: vocal.id_usuario,
          titulo: 'Nuevo motivo de aporte',
          mensaje: `${descText}${montoTexto} — Recauda los pagos de tu sector.`,
          url: '/cobro-aportes',
        }).catch(() => {});
      }

      // Notificar a comuneros afectados
      const usuariosAfectados = await prisma.usuario.findMany({
        where: { id_comunero: { in: comunerosAfectados.map(c => c.id_comunero) } },
      });
      for (const u of usuariosAfectados) {
        notificaciones.crearYNotificar({
          id_usuario: u.id_usuario,
          titulo: 'Nuevo aporte pendiente',
          mensaje: `${descText}${montoTexto}`,
          url: '/mis-cuentas',
        }).catch(() => {});
      }

      const totalComunerosDb = await prisma.comunero.count({ where: { estado: 'activo' } });
      return { ...motivo, total_excluidos: exceptuados?.length || 0, total_comuneros: totalComunerosDb, registros_creados: comunerosAfectados.length + (exceptuados?.length || 0) };
    });
  },

  async actualizarMotivo(id, datos) {
    const { descripcion, monto_base, es_voluntario, aplica_por_medidor, estado } = datos;

    const existente = await prisma.motivoAporte.findUnique({ where: { id_motivo_aporte: parseInt(id) } });
    if (!existente) throw new Error('Motivo de aporte no encontrado');

    // Solo bloquear si hay registros ya pagados
    const tieneRegistrosPagados = await prisma.registroAporte.count({
      where: { id_motivo_aporte: parseInt(id), estado: 'pagado' },
    });
    if (tieneRegistrosPagados > 0) {
      throw new Error('No se puede modificar un motivo que ya tiene pagos registrados');
    }

    const data = {};
    if (descripcion !== undefined) data.descripcion = descripcion?.trim();
    if (monto_base !== undefined) data.monto_base = monto_base ? parseFloat(monto_base) : null;
    if (es_voluntario !== undefined) data.es_voluntario = es_voluntario;
    if (aplica_por_medidor !== undefined) data.aplica_por_medidor = aplica_por_medidor;
    if (estado !== undefined) data.estado = estado;

    return prisma.$transaction(async (tx) => {
      const motivo = await tx.motivoAporte.update({
        where: { id_motivo_aporte: parseInt(id) },
        data,
      });

      return motivo;
    });
  },

  async eliminarMotivo(id) {
    const existente = await prisma.motivoAporte.findUnique({ where: { id_motivo_aporte: parseInt(id) } });
    if (!existente) throw new Error('Motivo de aporte no encontrado');

    // Solo bloquear si hay pagos registrados
    const tienePagados = await prisma.registroAporte.count({
      where: { id_motivo_aporte: parseInt(id), estado: 'pagado' },
    });
    if (tienePagados > 0) {
      throw new Error('No se puede eliminar un motivo que ya tiene pagos registrados');
    }

    // Eliminar registros pendientes/exceptuados y el motivo
    await prisma.registroAporte.deleteMany({ where: { id_motivo_aporte: parseInt(id) } });
    await prisma.motivoAporte.delete({ where: { id_motivo_aporte: parseInt(id) } });
    return { mensaje: 'Motivo de aporte eliminado exitosamente' };
  },

  async listarPendientesPorSector(idSector) {
    const motivos = await prisma.motivoAporte.findMany({
      where: { estado: 'activo' },
      include: {
        tipo_aporte: true,
        registros_aporte: {
          select: { id_comunero: true, estado: true, monto: true, tipo_contribucion: true },
        },
      },
      orderBy: { fecha_creacion: 'desc' },
    });

    const comuneros = await prisma.comunero.findMany({
      where: { estado: 'activo', id_sector: parseInt(idSector) },
      include: { sector: true },
      orderBy: [{ apellidos: 'asc' }, { nombres: 'asc' }],
    });

    return motivos.map((motivo) => {
      const registrosMap = new Map(
        motivo.registros_aporte.map((r) => [r.id_comunero, r])
      );

      const pendientes = comuneros
        .filter((c) => {
          const registro = registrosMap.get(c.id_comunero);
          // Mostrar solo los que tienen estado 'pendiente' o no tienen registro aún
          return !registro || registro.estado === 'pendiente';
        })
        .map((c) => {
          const registro = registrosMap.get(c.id_comunero);
          return {
            id_comunero: c.id_comunero,
            id_registro_aporte: registro?.id_registro_aporte,
            nombres: c.nombres,
            apellidos: c.apellidos,
            cedula: c.cedula,
            sector: c.sector?.nombre_sector,
            cantidad_medidores: c.cantidad_medidores || 1,
            estado: registro?.estado || 'pendiente',
            monto: registro?.monto ? Number(registro.monto) : null,
            tipo_contribucion: registro?.tipo_contribucion || null,
          };
        });

      // Separar pendientes de los ya procesados
      const registrados = comuneros.filter((c) => {
        const registro = registrosMap.get(c.id_comunero);
        return registro && registro.estado !== 'pendiente';
      }).map((c) => ({
        id_comunero: c.id_comunero,
        nombres: c.nombres,
        apellidos: c.apellidos,
        cedula: c.cedula,
        estado: registrosMap.get(c.id_comunero)?.estado || 'pagado',
        tipo_contribucion: registrosMap.get(c.id_comunero)?.tipo_contribucion || 'dinero',
      }));

      return {
        id_motivo_aporte: motivo.id_motivo_aporte,
        descripcion: motivo.descripcion,
        tipo_aporte: motivo.tipo_aporte?.nombre_tipo_aporte,
        monto_base: motivo.monto_base ? Number(motivo.monto_base) : null,
        es_voluntario: motivo.es_voluntario,
        aplica_por_medidor: motivo.aplica_por_medidor,
        pendientes,
        registrados,
      };
    });
  },

  async registrarPago(datos, usuarioId) {
    const { id_motivo_aporte, id_comunero, monto, metodo_pago, tipo_contribucion, detalle_material } = datos;

    if (!id_motivo_aporte || !id_comunero) {
      throw new Error('Motivo de aporte y comunero son requeridos');
    }

    const motivo = await prisma.motivoAporte.findUnique({
      where: { id_motivo_aporte: parseInt(id_motivo_aporte) },
    });
    if (!motivo) throw new Error('Motivo de aporte no encontrado');

    // Buscar el registro pendiente
    const registro = await prisma.registroAporte.findUnique({
      where: {
        id_motivo_aporte_id_comunero: {
          id_motivo_aporte: parseInt(id_motivo_aporte),
          id_comunero: parseInt(id_comunero),
        },
      },
    });

    if (!registro) {
      throw new Error('No hay registro pendiente para este comunero');
    }

    if (registro.estado !== 'pendiente') {
      throw new Error('Este registro ya ha sido procesado (pagado o exceptuado)');
    }

    let montoFinal = monto ? parseFloat(monto) : null;
    if (montoFinal === null && motivo.monto_base) {
      const comunero = await prisma.comunero.findUnique({ where: { id_comunero: parseInt(id_comunero) } });
      const factor = motivo.aplica_por_medidor ? (comunero?.cantidad_medidores || 1) : 1;
      montoFinal = Number(motivo.monto_base) * factor;
    }

    const actualizado = await prisma.registroAporte.update({
      where: { id_registro_aporte: registro.id_registro_aporte },
      data: {
        estado: 'pagado',
        monto: montoFinal,
        tipo_contribucion: tipo_contribucion || 'dinero',
        metodo_pago: metodo_pago || 'efectivo',
        detalle: detalle_material?.trim() || null,
        registrado_por: usuarioId,
        fecha_registro: new Date(),
      },
      include: {
        comunero: true,
        motivo_aporte: { include: { tipo_aporte: true } },
      },
    });

    notificaciones.notificarAComunero(
      actualizado.id_comunero,
      'Pago de aporte registrado',
      `Tu aporte de $${Number(montoFinal || 0).toFixed(2)} por ${actualizado.motivo_aporte?.descripcion || 'aporte'} ha sido registrado.`,
      '/mis-cuentas'
    ).catch(() => {});

    return actualizado;
  },

  //no se registra un aporte como deudas, sino que el estado del aporte se mantiene en pendiente mientras no se page.
  /*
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
          motivo: motivo || `Aporte no pagado: ${motivoAporte.descripcion}`,
          registrado_por: usuarioId,
        },
      });
      
      return registro;
    });
  },
  */

  async exceptuarPago(idRegistro, detalle, usuarioId) {
    const registro = await prisma.registroAporte.findUnique({
      where: { id_registro_aporte: parseInt(idRegistro) },
    });

    if (!registro) {
      throw new Error('Registro de aporte no encontrado');
    }

    if (registro.estado !== 'pendiente') {
      throw new Error('Este registro ya ha sido procesado');
    }

    return prisma.registroAporte.update({
      where: { id_registro_aporte: parseInt(idRegistro) },
      data: {
        estado: 'exceptuado',
        detalle: detalle || 'Exceptuado por el vocal',
        registrado_por: usuarioId,
        fecha_registro: new Date(),
      },
    });
  },

  async listarPorComunero(idSector) {
    const [comuneros, motivos] = await Promise.all([
      prisma.comunero.findMany({
        where: { estado: 'activo', id_sector: parseInt(idSector) },
        include: { sector: true },
        orderBy: [{ apellidos: 'asc' }, { nombres: 'asc' }],
      }),
      prisma.motivoAporte.findMany({
        where: { estado: 'activo' },
        include: {
          tipo_aporte: true,
          registros_aporte: {
            include: {
              comunero: { select: { nombres: true, apellidos: true, cedula: true, cantidad_medidores: true } },
            },
          },
        },
        orderBy: { fecha_creacion: 'desc' },
      }),
    ]);

    return comuneros.map((comunero) => {
      const registros = [];
      for (const motivo of motivos) {
        const registro = motivo.registros_aporte.find((r) => r.id_comunero === comunero.id_comunero);
        if (registro) {
          registros.push({
            id_registro_aporte: registro.id_registro_aporte,
            id_motivo_aporte: motivo.id_motivo_aporte,
            motivo_descripcion: motivo.descripcion,
            tipo_aporte: motivo.tipo_aporte?.nombre_tipo_aporte,
            monto_base: motivo.monto_base ? Number(motivo.monto_base) : null,
            aplica_por_medidor: motivo.aplica_por_medidor,
            es_voluntario: motivo.es_voluntario,
            estado: registro.estado,
            monto: registro.monto ? Number(registro.monto) : null,
            tipo_contribucion: registro.tipo_contribucion,
            metodo_pago: registro.metodo_pago,
            detalle: registro.detalle,
            fecha_registro: registro.fecha_registro,
          });
        } else {
          registros.push({
            id_registro_aporte: null,
            id_motivo_aporte: motivo.id_motivo_aporte,
            motivo_descripcion: motivo.descripcion,
            tipo_aporte: motivo.tipo_aporte?.nombre_tipo_aporte,
            monto_base: motivo.monto_base ? Number(motivo.monto_base) : null,
            aplica_por_medidor: motivo.aplica_por_medidor,
            es_voluntario: motivo.es_voluntario,
            estado: 'pendiente',
            monto: null,
            tipo_contribucion: null,
            metodo_pago: null,
            detalle: null,
            fecha_registro: null,
          });
        }
      }

      const pagados = registros.filter((r) => r.estado === 'pagado');
      const pendientes = registros.filter((r) => r.estado === 'pendiente');
      const exceptuados = registros.filter((r) => r.estado === 'exceptuado');

      return {
        comunero: {
          id_comunero: comunero.id_comunero,
          nombres: comunero.nombres,
          apellidos: comunero.apellidos,
          cedula: comunero.cedula,
          cantidad_medidores: comunero.cantidad_medidores || 1,
          sector: comunero.sector?.nombre_sector,
        },
        resumen: {
          pendientes: pendientes.length,
          pagados: pagados.length,
          exceptuados: exceptuados.length,
          total_pagado: pagados.reduce((s, r) => s + Number(r.monto || 0), 0),
        },
        registros,
      };
    });
  },

  // Editar/eliminar registro antes de pagar
  async editarRegistro(idRegistro, datos) {
    const registro = await prisma.registroAporte.findUnique({
      where: { id_registro_aporte: parseInt(idRegistro) },
    });
    if (!registro) throw new Error('Registro no encontrado');
    if (registro.estado !== 'pendiente') throw new Error('No se puede editar un registro ya pagado o exceptuado');

    return prisma.registroAporte.update({
      where: { id_registro_aporte: parseInt(idRegistro) },
      data: {
        monto: datos.monto !== undefined ? parseFloat(datos.monto) : undefined,
        estado: datos.estado || undefined,
        detalle: datos.detalle?.trim() || undefined,
      },
    });
  },

  async eliminarRegistro(idRegistro) {
    const registro = await prisma.registroAporte.findUnique({
      where: { id_registro_aporte: parseInt(idRegistro) },
    });
    if (!registro) throw new Error('Registro no encontrado');
    if (registro.estado !== 'pendiente') throw new Error('No se puede eliminar un registro que ya tiene pagos');

    return prisma.registroAporte.delete({
      where: { id_registro_aporte: parseInt(idRegistro) },
    });
  },
};

export default servicioAportes;
