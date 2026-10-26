import prisma from '../utils/prisma.js';
import servicioMovimientos from './servicioMovimientos.js';

const buildWhereBase = ({ fecha_inicio, fecha_fin, naturaleza, id_periodo_gestion } = {}) => {
  // Solo incluir movimientos activos — excluir los anulados del dashboard
  const where = { estado: 'activo' };
  if (id_periodo_gestion) {
    where.id_periodo_gestion = parseInt(id_periodo_gestion);
  }
  if (fecha_inicio || fecha_fin) {
    where.fecha_movimiento = {};
    if (fecha_inicio) where.fecha_movimiento.gte = new Date(fecha_inicio);
    if (fecha_fin) where.fecha_movimiento.lte = new Date(fecha_fin + 'T23:59:59');
  }
  if (naturaleza && naturaleza !== 'todas') {
    where.tipo_movimiento = { naturaleza: { contains: naturaleza.trim().toLowerCase(), mode: 'insensitive' } };
  }
  return where;
};

async function resolverIdPeriodo(filtros = {}) {
  let idPeriodo = filtros.id_periodo_gestion;
  if (!idPeriodo && filtros.todos !== 'true' && filtros.todos !== true) {
    const periodoActivo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });
    if (periodoActivo) idPeriodo = periodoActivo.id_periodo_gestion;
  }
  return idPeriodo ? parseInt(idPeriodo) : null;
}

const servicioDashboard = {
  async obtenerDashboard(filtros = {}) {
    const idPeriodo = await resolverIdPeriodo(filtros);
    const where = buildWhereBase({ ...filtros, id_periodo_gestion: idPeriodo });

    // Obtener el resumen absoluto para asegurar la existencia del saldo inicial y el saldo disponible real
    const resumenAbs = await servicioMovimientos.obtenerResumen({ id_periodo_gestion: idPeriodo });

    const [totalIngresos, totalGastos] = await Promise.all([
      prisma.movimiento.aggregate({
        where: { ...where, tipo_movimiento: { naturaleza: { contains: 'ingreso', mode: 'insensitive' } } },
        _sum: { monto: true },
      }),
      prisma.movimiento.aggregate({
        where: { ...where, tipo_movimiento: { naturaleza: { contains: 'egreso', mode: 'insensitive' } } },
        _sum: { monto: true },
      }),
    ]);

    const ingresos = Number(totalIngresos._sum.monto || 0);
    const gastos = Number(totalGastos._sum.monto || 0);

    const resultado = {
      resumen: {
        total_ingresos: ingresos,
        total_gastos: gastos,
        saldo: resumenAbs.saldo_disponible, // Saldo disponible real en caja
      },
    };

    if (filtros.id_comunero) {
      const [aportesPagados, multasPagadas] = await Promise.all([
        prisma.registroAporte.count({
          where: { id_comunero: parseInt(filtros.id_comunero), estado: 'pagado' },
        }),
        prisma.t_multas.count({
          where: { id_comunero: parseInt(filtros.id_comunero), estado: { in: ['pagado', 'consolidado'] } },
        }),
      ]);

      resultado.comunero = {
        aportes_pagados: aportesPagados,
        multas_pagadas: multasPagadas,
      };
    }

    return resultado;
  },

  async obtenerMovimientosRecientes(filtros = {}) {
    const idPeriodo = await resolverIdPeriodo(filtros);
    const where = buildWhereBase({ ...filtros, id_periodo_gestion: idPeriodo });
    return prisma.movimiento.findMany({
      where,
      include: { tipo_movimiento: true },
      orderBy: { fecha_movimiento: 'desc' },
    });
  },

  async obtenerTendenciaMensual(filtros = {}) {
    const idPeriodo = await resolverIdPeriodo(filtros);
    const where = buildWhereBase({ ...filtros, id_periodo_gestion: idPeriodo });

    const movimientos = await prisma.movimiento.findMany({
      where,
      include: { tipo_movimiento: true },
      orderBy: { fecha_movimiento: 'asc' },
    });

    const meses = {};
    for (const m of movimientos) {
      const mes = m.fecha_movimiento.toISOString().slice(0, 7);
      if (!meses[mes]) meses[mes] = { mes, ingresos: 0, gastos: 0, saldo: 0 };
      const monto = Number(m.monto);
      const nat = m.tipo_movimiento?.naturaleza?.trim()?.toLowerCase();
      if (nat === 'ingreso') meses[mes].ingresos += monto;
      else if (nat === 'egreso') meses[mes].gastos += monto;
    }

    return Object.values(meses).map((m) => ({ ...m, saldo: m.ingresos - m.gastos }));
  },

  async obtenerDistribucion(filtros = {}, naturaleza) {
    const idPeriodo = await resolverIdPeriodo(filtros);
    const where = {
      estado: 'activo', // Excluir movimientos anulados
      ...(idPeriodo ? { id_periodo_gestion: idPeriodo } : {}),
      tipo_movimiento: { naturaleza: { contains: naturaleza, mode: 'insensitive' } },
    };
    if (filtros.fecha_inicio) where.fecha_movimiento = { ...where.fecha_movimiento, gte: new Date(filtros.fecha_inicio) };
    if (filtros.fecha_fin) where.fecha_movimiento = { ...where.fecha_movimiento, lte: new Date(filtros.fecha_fin + 'T23:59:59') };

    const movimientos = await prisma.movimiento.findMany({
      where,
      include: { tipo_movimiento: true },
    });

    const cats = {};
    for (const m of movimientos) {
      const nombre = m.tipo_movimiento?.nombre_tipo_movimiento || 'Sin categoría';
      if (!cats[nombre]) cats[nombre] = { nombre, total: 0, cantidad: 0 };
      cats[nombre].total += Number(m.monto);
      cats[nombre].cantidad++;
    }

    return Object.values(cats).sort((a, b) => b.total - a.total);
  },

  async obtenerSectores() {
    return prisma.sector.findMany({ orderBy: { nombre_sector: 'asc' } });
  },
};

export default servicioDashboard;
