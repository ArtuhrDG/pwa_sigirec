import prisma from '../utils/prisma.js';

const CARGOS = ['presidente', 'tesorero', 'secretario'];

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
      await tx.directiva.update({
        where: { id_directiva: parseInt(idDirectiva) },
        data: { activo: false, fecha_finalizacion: new Date(), motivo_finalizacion: motivo || 'Reemplazo individual', finalizado_por: usuarioActualId },
      });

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

      return { mensaje: `${directiva.cargo} reemplazado exitosamente`, nuevo };
    });
  },

  async cambioCompletoDirectiva(nuevosCargos, usuarioActualId) {
    const periodo = await this.obtenerPeriodoActivo();
    const fecha = new Date();
    const mes = fecha.getMonth() + 1;

    if (mes < 12) {
      throw new Error('El cambio completo de directiva solo puede realizarse en diciembre');
    }

    return prisma.$transaction(async (tx) => {
      await tx.directiva.updateMany({
        where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
        data: { activo: false, fecha_finalizacion: fecha, motivo_finalizacion: 'Cambio completo de directiva', finalizado_por: usuarioActualId },
      });

      const creados = [];
      for (const nc of nuevosCargos) {
        const d = await tx.directiva.create({
          data: {
            id_periodo_gestion: periodo.id_periodo_gestion,
            id_usuario: parseInt(nc.id_usuario),
            cargo: nc.cargo,
            activo: true,
          },
        });
        creados.push(d);
      }

      return { mensaje: 'Directiva cambiada exitosamente', miembros: creados.length };
    });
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

    return prisma.$transaction(async (tx) => {
      await tx.directiva.updateMany({
        where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
        data: { activo: false, fecha_finalizacion: new Date(), motivo_finalizacion: 'Cierre de periodo', finalizado_por: usuarioActualId },
      });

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
    return prisma.periodoGestion.findMany({ orderBy: { anio: 'desc' } });
  },
};

export default servicioDirectiva;
