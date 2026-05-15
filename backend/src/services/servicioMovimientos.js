import prisma from '../utils/prisma.js';

const servicioMovimientos = {
  async listarTipos(naturaleza) {
    const where = {};
    if (naturaleza) where.naturaleza = naturaleza.toUpperCase();
    return prisma.tipoMovimiento.findMany({ where, orderBy: { nombre_tipo_movimiento: 'asc' } });
  },

  async listarMovimientos(filtros = {}) {
    const { tipo, fecha_desde, fecha_hasta, busqueda, id_tipo_movimiento } = filtros;
    const where = { eliminado: false };

    if (tipo) {
      where.tipo_movimiento = { naturaleza: tipo === 'ingreso' ? 'I' : 'E' };
    }
    if (id_tipo_movimiento) {
      where.id_tipo_movimiento = parseInt(id_tipo_movimiento);
    }
    if (fecha_desde || fecha_hasta) {
      where.fecha_movimiento = {};
      if (fecha_desde) where.fecha_movimiento.gte = new Date(fecha_desde);
      if (fecha_hasta) where.fecha_movimiento.lte = new Date(fecha_hasta);
    }
    if (busqueda && busqueda.trim()) {
      where.detalle = { contains: busqueda.trim(), mode: 'insensitive' };
    }

    return prisma.movimiento.findMany({
      where,
      include: {
        tipo_movimiento: true,
        periodo_gestion: true,
        usuario: { select: { nombre_usuario: true } },
      },
      orderBy: { fecha_movimiento: 'desc' },
    });
  },

  async obtenerResumen() {
    const where = { eliminado: false };
    const [ingresos, gastos] = await Promise.all([
      prisma.movimiento.aggregate({ where: { ...where, tipo_movimiento: { naturaleza: 'I' } }, _sum: { monto: true }, _count: true }),
      prisma.movimiento.aggregate({ where: { ...where, tipo_movimiento: { naturaleza: 'E' } }, _sum: { monto: true }, _count: true }),
    ]);

    const totalIngresos = Number(ingresos._sum.monto || 0);
    const totalGastos = Number(gastos._sum.monto || 0);

    return {
      total_ingresos: totalIngresos,
      total_gastos: totalGastos,
      saldo: totalIngresos - totalGastos,
      cantidad_ingresos: ingresos._count,
      cantidad_gastos: gastos._count,
    };
  },

  async obtenerMovimiento(id) {
    const mov = await prisma.movimiento.findUnique({
      where: { id_movimiento: parseInt(id) },
      include: {
        tipo_movimiento: true,
        periodo_gestion: true,
        usuario: { select: { nombre_usuario: true } },
      },
    });
    if (!mov || mov.eliminado) throw new Error('Movimiento no encontrado');
    return mov;
  },

  async crearMovimiento(datos, usuarioId) {
    const { id_tipo_movimiento, monto, detalle, fecha_movimiento } = datos;

    if (!id_tipo_movimiento || !monto) {
      throw new Error('Tipo de movimiento y monto son obligatorios');
    }

    const tipo = await prisma.tipoMovimiento.findUnique({ where: { id_tipo_movimiento: parseInt(id_tipo_movimiento) } });
    if (!tipo) throw new Error('Tipo de movimiento no encontrado');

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

    return prisma.movimiento.create({
      data: {
        id_tipo_movimiento: parseInt(id_tipo_movimiento),
        id_periodo_gestion: periodo.id_periodo_gestion,
        monto: parseFloat(monto),
        detalle: detalle?.trim() || null,
        fecha_movimiento: fecha_movimiento ? new Date(fecha_movimiento) : new Date(),
        registrado_por: usuarioId,
      },
      include: { tipo_movimiento: true, periodo_gestion: true },
    });
  },

  async actualizarMovimiento(id, datos) {
    const existente = await prisma.movimiento.findUnique({ where: { id_movimiento: parseInt(id) } });
    if (!existente || existente.eliminado) throw new Error('Movimiento no encontrado');

    const tieneRegistros = await prisma.registroAporte.count({ where: { id_movimiento: parseInt(id) } });
    const tieneDeudas = await prisma.deuda.count({ where: { id_movimiento: parseInt(id) } });
    if (tieneRegistros > 0 || tieneDeudas > 0) {
      throw new Error('No se puede editar un movimiento que tiene registros asociados');
    }

    const { id_tipo_movimiento, monto, detalle, fecha_movimiento } = datos;
    const data = {};
    if (id_tipo_movimiento !== undefined) data.id_tipo_movimiento = parseInt(id_tipo_movimiento);
    if (monto !== undefined) data.monto = parseFloat(monto);
    if (detalle !== undefined) data.detalle = detalle?.trim() || null;
    if (fecha_movimiento !== undefined) data.fecha_movimiento = new Date(fecha_movimiento);

    return prisma.movimiento.update({
      where: { id_movimiento: parseInt(id) },
      data,
      include: { tipo_movimiento: true },
    });
  },

  async eliminarMovimiento(id) {
    const existente = await prisma.movimiento.findUnique({ where: { id_movimiento: parseInt(id) } });
    if (!existente || existente.eliminado) throw new Error('Movimiento no encontrado');

    const tieneRegistros = await prisma.registroAporte.count({ where: { id_movimiento: parseInt(id) } });
    const tieneDeudas = await prisma.deuda.count({ where: { id_movimiento: parseInt(id) } });
    if (tieneRegistros > 0 || tieneDeudas > 0) {
      throw new Error('No se puede eliminar un movimiento que tiene registros asociados');
    }

    return prisma.movimiento.update({
      where: { id_movimiento: parseInt(id) },
      data: { eliminado: true },
    });
  },
};

export default servicioMovimientos;
