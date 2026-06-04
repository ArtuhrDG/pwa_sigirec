import prisma from '../utils/prisma.js';
import { validarFechaPeriodoActivo } from '../utils/validadorFecha.js';

function buildWhereBase(filtros = {}) {
  const { tipo, fecha_desde, fecha_hasta, busqueda, id_tipo_movimiento } = filtros;
  const where = { estado: 'activo' };

  if (tipo) {
    where.tipo_movimiento = { naturaleza: tipo === 'ingreso' ? 'ingreso' : 'egreso' };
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
  return where;
}

const servicioMovimientos = {
  async listarTipos(naturaleza) {
    const where = {};
    if (naturaleza) where.naturaleza = naturaleza.toLowerCase();
    return prisma.tipoMovimiento.findMany({ where, orderBy: { nombre_tipo_movimiento: 'asc' } });
  },

  async listarMovimientos(filtros = {}) {
    const where = buildWhereBase(filtros);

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

  async obtenerResumen(filtros = {}) {
    const { fecha_desde, fecha_hasta, busqueda, id_tipo_movimiento } = filtros;
    const whereBase = { estado: 'activo' };

    if (fecha_desde || fecha_hasta) {
      whereBase.fecha_movimiento = {};
      if (fecha_desde) whereBase.fecha_movimiento.gte = new Date(fecha_desde);
      if (fecha_hasta) whereBase.fecha_movimiento.lte = new Date(fecha_hasta);
    }
    if (busqueda && busqueda.trim()) {
      whereBase.detalle = { contains: busqueda.trim(), mode: 'insensitive' };
    }
    if (id_tipo_movimiento) {
      whereBase.id_tipo_movimiento = parseInt(id_tipo_movimiento);
    }

    const [ingresos, egresos] = await Promise.all([
      prisma.movimiento.aggregate({
        where: { ...whereBase, tipo_movimiento: { naturaleza: 'ingreso' } },
        _sum: { monto: true },
      }),
      prisma.movimiento.aggregate({
        where: { ...whereBase, tipo_movimiento: { naturaleza: 'egreso' } },
        _sum: { monto: true },
      }),
    ]);

    const totalIngresos = Number(ingresos._sum.monto || 0);
    const totalEgresos = Number(egresos._sum.monto || 0);

    return {
      total_ingresos: totalIngresos,
      total_egresos: totalEgresos,
      saldo: totalIngresos - totalEgresos,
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
    if (!mov || mov.estado !== 'activo') throw new Error('Movimiento no encontrado');
    return mov;
  },

  async crearMovimiento(datos, usuarioId) {
    const { id_tipo_movimiento, monto, detalle, fecha_movimiento } = datos;

    if (!id_tipo_movimiento || !monto) {
      throw new Error('Tipo de movimiento y monto son obligatorios');
    }

    const tipo = await prisma.tipoMovimiento.findUnique({ where: { id_tipo_movimiento: parseInt(id_tipo_movimiento) } });
    if (!tipo) throw new Error('Tipo de movimiento no encontrado');

    // Validar que la fecha pertenece al año del periodo activo
    await validarFechaPeriodoActivo(fecha_movimiento, 'La fecha del movimiento');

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
    if (!existente || existente.estado !== 'activo') throw new Error('Movimiento no encontrado');
    if (existente.consolidado) throw new Error('No se puede editar un movimiento consolidado');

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
    if (!existente || existente.estado !== 'activo') throw new Error('Movimiento no encontrado');
    if (existente.consolidado) throw new Error('No se puede eliminar un movimiento consolidado');

    return prisma.movimiento.update({
      where: { id_movimiento: parseInt(id) },
      data: { estado: 'anulado' },
    });
  },
};

export default servicioMovimientos;