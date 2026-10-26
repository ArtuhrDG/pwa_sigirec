import prisma from '../utils/prisma.js';
import { validarFechaPeriodoActivo } from '../utils/validadorFecha.js';

function buildWhereBase(filtros = {}) {
  const { tipo, fecha_desde, fecha_hasta, busqueda, id_tipo_movimiento, id_periodo_gestion } = filtros;
  const where = { estado: 'activo' };

  if (id_periodo_gestion) {
    where.id_periodo_gestion = parseInt(id_periodo_gestion);
  }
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

async function asegurarMovimientoSaldoInicial(periodo) {
  if (!periodo || Number(periodo.saldo_inicial || 0) <= 0) return;

  const exist = await prisma.movimiento.findFirst({
    where: {
      id_periodo_gestion: periodo.id_periodo_gestion,
      estado: 'activo',
      detalle: { contains: 'Saldo inicial' }
    }
  });

  if (!exist) {
    let tipoIngreso = await prisma.tipoMovimiento.findFirst({
      where: { nombre_tipo_movimiento: { contains: 'Saldo Inicial', mode: 'insensitive' } }
    });
    if (!tipoIngreso) {
      tipoIngreso = await prisma.tipoMovimiento.findFirst({
        where: { naturaleza: { contains: 'ingreso', mode: 'insensitive' } }
      });
    }
    if (tipoIngreso) {
      await prisma.movimiento.create({
        data: {
          id_tipo_movimiento: tipoIngreso.id_tipo_movimiento,
          id_periodo_gestion: periodo.id_periodo_gestion,
          monto: Number(periodo.saldo_inicial),
          detalle: `Saldo inicial del periodo ${periodo.anio}`,
          fecha_movimiento: new Date(periodo.fecha_inicio),
          registrado_por: 1, // Fallback a id 1 (sistema/admin)
        }
      });
    }
  }
}

const servicioMovimientos = {
  async listarTipos(naturaleza) {
    const where = {};
    if (naturaleza) where.naturaleza = naturaleza.toLowerCase();
    return prisma.tipoMovimiento.findMany({ where, orderBy: { nombre_tipo_movimiento: 'asc' } });
  },

  async listarMovimientos(filtros = {}) {
    let idPeriodo = filtros.id_periodo_gestion;
    if (!idPeriodo && filtros.todos !== 'true' && filtros.todos !== true) {
      const periodoActivo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });
      if (periodoActivo) idPeriodo = periodoActivo.id_periodo_gestion;
    }
    const where = buildWhereBase({ ...filtros, id_periodo_gestion: idPeriodo });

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
    const { fecha_desde, fecha_hasta, busqueda, id_tipo_movimiento, id_periodo_gestion } = filtros;

    let periodo;
    if (id_periodo_gestion) {
      periodo = await prisma.periodoGestion.findUnique({ where: { id_periodo_gestion: parseInt(id_periodo_gestion) } });
    } else {
      periodo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });
    }

    if (periodo) {
      await asegurarMovimientoSaldoInicial(periodo);
    }

    const whereBase = { estado: 'activo' };
    if (periodo) {
      whereBase.id_periodo_gestion = periodo.id_periodo_gestion;
    }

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

    const whereAbs = { estado: 'activo' };
    if (periodo) {
      whereAbs.id_periodo_gestion = periodo.id_periodo_gestion;
    }

    const [absIngresos, absEgresos] = await Promise.all([
      prisma.movimiento.aggregate({
        where: { ...whereAbs, tipo_movimiento: { naturaleza: 'ingreso' } },
        _sum: { monto: true },
      }),
      prisma.movimiento.aggregate({
        where: { ...whereAbs, tipo_movimiento: { naturaleza: 'egreso' } },
        _sum: { monto: true },
      }),
    ]);
    const absoluteIngresos = Number(absIngresos._sum.monto || 0);
    const absoluteEgresos = Number(absEgresos._sum.monto || 0);
    const absoluteSaldoDisponible = absoluteIngresos - absoluteEgresos;

    const saldoInicial = periodo ? Number(periodo.saldo_inicial || 0) : 0;

    return {
      total_ingresos: totalIngresos,
      total_egresos: totalEgresos,
      saldo: totalIngresos - totalEgresos,
      saldo_inicial: saldoInicial,
      saldo_disponible: absoluteSaldoDisponible,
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

    // Validar saldo disponible si es egreso
    if (tipo.naturaleza === 'egreso') {
      await asegurarMovimientoSaldoInicial(periodo);
      const [ingresos, egresos] = await Promise.all([
        prisma.movimiento.aggregate({
          where: { id_periodo_gestion: periodo.id_periodo_gestion, estado: 'activo', tipo_movimiento: { naturaleza: 'ingreso' } },
          _sum: { monto: true },
        }),
        prisma.movimiento.aggregate({
          where: { id_periodo_gestion: periodo.id_periodo_gestion, estado: 'activo', tipo_movimiento: { naturaleza: 'egreso' } },
          _sum: { monto: true },
        }),
      ]);
      const totalIngresos = Number(ingresos._sum.monto || 0);
      const totalEgresos = Number(egresos._sum.monto || 0);
      const saldoDisponible = totalIngresos - totalEgresos;

      if (parseFloat(monto) > saldoDisponible) {
        throw new Error(`Saldo insuficiente para registrar este egreso. Saldo disponible: $${saldoDisponible.toFixed(2)}`);
      }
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
    const existente = await prisma.movimiento.findUnique({
      where: { id_movimiento: parseInt(id) },
      include: { tipo_movimiento: true }
    });
    if (!existente || existente.estado !== 'activo') throw new Error('Movimiento no encontrado');
    if (existente.detalle && existente.detalle.includes('Saldo inicial')) {
      throw new Error('No se permite modificar ni eliminar el movimiento de saldo inicial.');
    }
    if (existente.consolidado) throw new Error('No se puede editar un movimiento consolidado');

    const { id_tipo_movimiento, monto, detalle, fecha_movimiento } = datos;

    let nuevoTipo = existente.tipo_movimiento;
    if (id_tipo_movimiento !== undefined && parseInt(id_tipo_movimiento) !== existente.id_tipo_movimiento) {
      nuevoTipo = await prisma.tipoMovimiento.findUnique({ where: { id_tipo_movimiento: parseInt(id_tipo_movimiento) } });
      if (!nuevoTipo) throw new Error('Tipo de movimiento no encontrado');
    }

    const nuevoMonto = monto !== undefined ? parseFloat(monto) : Number(existente.monto);

    if (nuevoTipo.naturaleza === 'egreso') {
      const periodo = await prisma.periodoGestion.findFirst({
        where: { id_periodo_gestion: existente.id_periodo_gestion }
      });

      await asegurarMovimientoSaldoInicial(periodo);

      // Calcular saldo base excluyendo este movimiento
      const [ingresos, egresos] = await Promise.all([
        prisma.movimiento.aggregate({
          where: {
            id_periodo_gestion: existente.id_periodo_gestion,
            estado: 'activo',
            id_movimiento: { not: existente.id_movimiento },
            tipo_movimiento: { naturaleza: 'ingreso' }
          },
          _sum: { monto: true },
        }),
        prisma.movimiento.aggregate({
          where: {
            id_periodo_gestion: existente.id_periodo_gestion,
            estado: 'activo',
            id_movimiento: { not: existente.id_movimiento },
            tipo_movimiento: { naturaleza: 'egreso' }
          },
          _sum: { monto: true },
        }),
      ]);

      const totalIngresos = Number(ingresos._sum.monto || 0);
      const totalEgresos = Number(egresos._sum.monto || 0);
      const saldoBase = totalIngresos - totalEgresos;

      if (nuevoMonto > saldoBase) {
        throw new Error(`Saldo insuficiente para registrar este egreso. Saldo disponible máximo: $${saldoBase.toFixed(2)}`);
      }
    }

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
    if (existente.detalle && existente.detalle.includes('Saldo inicial')) {
      throw new Error('No se permite modificar ni eliminar el movimiento de saldo inicial.');
    }
    if (existente.consolidado) throw new Error('No se puede eliminar un movimiento consolidado');

    return prisma.movimiento.update({
      where: { id_movimiento: parseInt(id) },
      data: { estado: 'anulado' },
    });
  },
};

export default servicioMovimientos;