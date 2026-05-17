import prisma from '../utils/prisma.js';

const CARGOS = ['presidente', 'tesorero', 'secretario'];

// =============================================================================
// Helpers de gestión del rol 'directivo' en t_usuarios_roles
// =============================================================================

async function _asignarDirectivo(idUsuario, tx) {
  const rol = await tx.rol.findFirst({
    where: { nombre_rol: { equals: 'directivo', mode: 'insensitive' } },
  });
  if (!rol) { console.warn('Rol "directivo" no encontrado en t_roles'); return; }
  await tx.usuarioRol.upsert({
    where: { id_usuario_id_rol: { id_usuario: idUsuario, id_rol: rol.id_rol } },
    update: { activo: true, fecha_revocacion: null, motivo_revocacion: null, revocado_por: null },
    create: { id_usuario: idUsuario, id_rol: rol.id_rol, activo: true },
  });
}

async function _revocarDirectivo(idUsuario, usuarioActualId, tx) {
  const rol = await tx.rol.findFirst({
    where: { nombre_rol: { equals: 'directivo', mode: 'insensitive' } },
  });
  if (!rol) return;
  await tx.usuarioRol.updateMany({
    where: { id_usuario: idUsuario, id_rol: rol.id_rol, activo: true },
    data: { activo: false, fecha_revocacion: new Date(), motivo_revocacion: 'Fin de periodo directivo', revocado_por: usuarioActualId },
  });
}

const servicioDirectiva = {
  async obtenerPeriodoActivo() {
    let periodo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });
    if (!periodo) {
      const anio = new Date().getFullYear();
      periodo = await prisma.periodoGestion.create({
        data: {
          anio,
          fecha_inicio: new Date(anio, 0, 1),
          fecha_fin: new Date(anio, 11, 31),
          estado: 'activo',
        },
      });
    }
    return periodo;
  },

  async obtenerDirectivaActual() {
    const periodo = await this.obtenerPeriodoActivo();

    const miembros = await prisma.directiva.findMany({
      where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
      include: {
        usuario: {
          select: {
            id_usuario: true,
            nombre_usuario: true,
            comunero: { select: { nombres: true, apellidos: true, cedula: true, sector: true } },
          },
        },
      },
    });

    const vocales = miembros.filter((d) => d.cargo === 'vocal');
    const directivos = miembros.filter((d) => CARGOS.includes(d.cargo));

    return {
      periodo: periodo.anio,
      id_periodo: periodo.id_periodo_gestion,
      estado: periodo.estado,
      fecha_inicio: periodo.fecha_inicio,
      fecha_fin: periodo.fecha_fin,
      presidente: directivos.find((d) => d.cargo === 'presidente') || null,
      tesorero: directivos.find((d) => d.cargo === 'tesorero') || null,
      secretario: directivos.find((d) => d.cargo === 'secretario') || null,
      vocales,
    };
  },

  async listarUsuariosConRoles() {
    return prisma.usuario.findMany({
      where: { estado: 'activo' },
      include: {
        comunero: { select: { nombres: true, apellidos: true } },
        usuarios_roles: {
          where: { activo: true },
          include: { rol: { select: { id_rol: true, nombre_rol: true } } },
        },
      },
    });
  },

  async reemplazarMiembro(idDirectiva, nuevoIdUsuario, motivo, usuarioActualId) {
    const directiva = await prisma.directiva.findUnique({ where: { id_directiva: parseInt(idDirectiva) } });
    if (!directiva) throw new Error('Miembro de directiva no encontrado');
    if (!directiva.activo) throw new Error('Este cargo ya no está activo');

    return prisma.$transaction(async (tx) => {
      // Finalizar cargo anterior
      await tx.directiva.update({
        where: { id_directiva: parseInt(idDirectiva) },
        data: { activo: false, fecha_finalizacion: new Date(), motivo_finalizacion: motivo || 'Reemplazo individual', finalizado_por: usuarioActualId },
      });

      // Revocar rol directivo del miembro saliente si ya no tiene otros cargos activos
      const otrosCargos = await tx.directiva.count({
        where: { id_usuario: directiva.id_usuario, activo: true, id_directiva: { not: parseInt(idDirectiva) } },
      });
      if (otrosCargos === 0) {
        await _revocarDirectivo(directiva.id_usuario, usuarioActualId, tx);
      }

      // Asignar nuevo miembro
      const nuevo = await tx.directiva.create({
        data: {
          id_periodo_gestion: directiva.id_periodo_gestion,
          id_usuario: parseInt(nuevoIdUsuario),
          cargo: directiva.cargo,
          activo: true,
        },
        include: {
          usuario: {
            select: { nombre_usuario: true, comunero: { select: { nombres: true, apellidos: true } } },
          },
        },
      });

      // Asignar rol directivo al nuevo miembro
      await _asignarDirectivo(parseInt(nuevoIdUsuario), tx);

      return { mensaje: `${directiva.cargo} reemplazado exitosamente`, nuevo };
    });
  },

  async asignarRoles(nuevosCargos, usuarioActualId) {
    let periodo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });

    if (!periodo) {
      const anio = new Date().getFullYear();
      periodo = await prisma.periodoGestion.create({
        data: {
          anio,
          fecha_inicio: new Date(anio, 0, 1),
          fecha_fin: new Date(anio, 11, 31),
          estado: 'activo',
        },
      });
    }

    const usuariosAsignados = new Set();
    const creados = [];
    for (const nc of nuevosCargos) {
      if (!nc.id_usuario) continue;
      const idUsuario = parseInt(nc.id_usuario);
      const d = await prisma.directiva.create({
        data: {
          id_periodo_gestion: periodo.id_periodo_gestion,
          id_usuario: idUsuario,
          cargo: nc.cargo,
          activo: true,
        },
      });
      creados.push(d);
      usuariosAsignados.add(idUsuario);
    }

    // Asignar rol 'directivo' a todos los usuarios que recibieron cargo
    for (const idUsuario of usuariosAsignados) {
      await _asignarDirectivo(idUsuario, prisma);
    }

    return { mensaje: `${creados.length} cargo(s) asignado(s) exitosamente`, miembros: creados.length, periodo: periodo.anio };
  },

  async cambioCompletoDirectiva(nuevosCargos, usuarioActualId, fechaInicio, fechaFin) {
    let periodo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });

    if (periodo) {
      const totalIngresos = await prisma.movimiento.aggregate({
        where: { id_periodo_gestion: periodo.id_periodo_gestion, eliminado: false, tipo_movimiento: { naturaleza: 'I' } },
        _sum: { monto: true },
      });
      const totalGastos = await prisma.movimiento.aggregate({
        where: { id_periodo_gestion: periodo.id_periodo_gestion, eliminado: false, tipo_movimiento: { naturaleza: 'E' } },
        _sum: { monto: true },
      });
      const saldoFinal = Number(totalIngresos._sum.monto || 0) - Number(totalGastos._sum.monto || 0);

      // Obtener miembros activos para revocar roles
      const miembrosActuales = await prisma.directiva.findMany({
        where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
      });

      await prisma.$transaction(async (tx) => {
        await tx.directiva.updateMany({
          where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
          data: { activo: false, fecha_finalizacion: new Date(), motivo_finalizacion: 'Cambio completo de directiva', finalizado_por: usuarioActualId },
        });

        // Revocar rol directivo de miembros salientes
        for (const m of miembrosActuales) {
          await _revocarDirectivo(m.id_usuario, usuarioActualId, tx);
        }

        await tx.periodoGestion.update({
          where: { id_periodo_gestion: periodo.id_periodo_gestion },
          data: { estado: 'cerrado', saldo_final: saldoFinal, cerrado_por: usuarioActualId, fecha_cierre: new Date() },
        });
      });
    }

    const inicio = fechaInicio ? new Date(fechaInicio) : new Date(new Date().getFullYear(), 0, 1);
    const fin = fechaFin ? new Date(fechaFin) : new Date(new Date().getFullYear(), 11, 31);
    const nuevoAnio = inicio.getFullYear();
    periodo = await prisma.periodoGestion.create({
      data: {
        anio: nuevoAnio,
        fecha_inicio: inicio,
        fecha_fin: fin,
        saldo_inicial: 0,
        estado: 'activo',
      },
    });

    const usuariosAsignados = new Set();
    const creados = [];
    for (const nc of nuevosCargos) {
      if (!nc.id_usuario) continue;
      const idUsuario = parseInt(nc.id_usuario);
      const d = await prisma.directiva.create({
        data: {
          id_periodo_gestion: periodo.id_periodo_gestion,
          id_usuario: idUsuario,
          cargo: nc.cargo,
          activo: true,
        },
      });
      creados.push(d);
      usuariosAsignados.add(idUsuario);
    }

    // Asignar rol directivo a los nuevos miembros
    for (const idUsuario of usuariosAsignados) {
      await _asignarDirectivo(idUsuario, prisma);
    }

    return { mensaje: `Directiva del periodo ${nuevoAnio} creada exitosamente`, miembros: creados.length, periodo: nuevoAnio };
  },

  async cerrarPeriodo(usuarioActualId) {
    const periodo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });
    if (!periodo) throw new Error('No hay un periodo activo');

    const totalIngresos = await prisma.movimiento.aggregate({
      where: { id_periodo_gestion: periodo.id_periodo_gestion, eliminado: false, tipo_movimiento: { naturaleza: 'I' } },
      _sum: { monto: true },
    });
    const totalGastos = await prisma.movimiento.aggregate({
      where: { id_periodo_gestion: periodo.id_periodo_gestion, eliminado: false, tipo_movimiento: { naturaleza: 'E' } },
      _sum: { monto: true },
    });

    const saldoFinal = Number(totalIngresos._sum.monto || 0) - Number(totalGastos._sum.monto || 0);

    // Obtener miembros activos para revocar roles
    const miembrosActuales = await prisma.directiva.findMany({
      where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
    });

    return prisma.$transaction(async (tx) => {
      await tx.directiva.updateMany({
        where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
        data: { activo: false, fecha_finalizacion: new Date(), motivo_finalizacion: 'Cierre de periodo', finalizado_por: usuarioActualId },
      });

      // Revocar rol directivo de todos los miembros del periodo cerrado
      for (const m of miembrosActuales) {
        await _revocarDirectivo(m.id_usuario, usuarioActualId, tx);
      }

      await tx.periodoGestion.update({
        where: { id_periodo_gestion: periodo.id_periodo_gestion },
        data: { estado: 'cerrado', saldo_final: saldoFinal, cerrado_por: usuarioActualId, fecha_cierre: new Date() },
      });

      const nuevoAnio = periodo.anio + 1;
      const nuevoPeriodo = await tx.periodoGestion.create({
        data: {
          anio: nuevoAnio,
          fecha_inicio: new Date(nuevoAnio, 0, 1),
          fecha_fin: new Date(nuevoAnio, 11, 31),
          saldo_inicial: saldoFinal,
          estado: 'activo',
        },
      });

      if (saldoFinal > 0) {
        const tipoIngreso = await tx.tipoMovimiento.findFirst({ where: { naturaleza: 'I' } });
        if (tipoIngreso) {
          await tx.movimiento.create({
            data: {
              id_tipo_movimiento: tipoIngreso.id_tipo_movimiento,
              id_periodo_gestion: nuevoPeriodo.id_periodo_gestion,
              monto: saldoFinal,
              detalle: `Saldo inicial del periodo ${nuevoAnio} (cierre de ${periodo.anio})`,
              fecha_movimiento: new Date(nuevoAnio, 0, 1),
              registrado_por: usuarioActualId,
            },
          });
        }
      }

      return { mensaje: `Periodo ${periodo.anio} cerrado exitosamente. Nuevo periodo ${nuevoAnio} iniciado.`, saldo_final: saldoFinal };
    });
  },

  async listarHistorialPeriodos() {
    const periodos = await prisma.periodoGestion.findMany({
      orderBy: { anio: 'desc' },
      include: {
        usuario_cierre: { select: { nombre_usuario: true } },
        directivas: {
          where: { activo: false },
          include: {
            usuario: {
              select: {
                nombre_usuario: true,
                comunero: { select: { nombres: true, apellidos: true } },
              },
            },
            usuario_finalizador: { select: { nombre_usuario: true } },
          },
        },
      },
    });

    return periodos.map((p) => ({
      id_periodo_gestion: p.id_periodo_gestion,
      anio: p.anio,
      fecha_inicio: p.fecha_inicio,
      fecha_fin: p.fecha_fin,
      saldo_inicial: Number(p.saldo_inicial),
      saldo_final: p.saldo_final ? Number(p.saldo_final) : null,
      estado: p.estado,
      cerrado_por: p.usuario_cierre?.nombre_usuario || null,
      fecha_cierre: p.fecha_cierre,
      miembros: p.directivas.map((d) => ({
        cargo: d.cargo,
        usuario: d.usuario?.nombre_usuario || 'Desconocido',
        nombre: d.usuario?.comunero ? `${d.usuario.comunero.nombres} ${d.usuario.comunero.apellidos}` : 'N/A',
        fecha_finalizacion: d.fecha_finalizacion,
        motivo_finalizacion: d.motivo_finalizacion,
      })),
    }));
  },
};

export default servicioDirectiva;
