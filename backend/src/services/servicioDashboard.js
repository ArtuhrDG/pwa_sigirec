import prisma from '../utils/prisma.js';

const servicioDashboard = {
  async obtenerDashboard(idComunero) {
    const whereMov = { eliminado: false };

    const [totalIngresos, totalGastos, aportesPagados, deudasPendientes] = await Promise.all([
      prisma.movimiento.aggregate({ where: { ...whereMov, tipo_movimiento: { naturaleza: 'I' } }, _sum: { monto: true } }),
      prisma.movimiento.aggregate({ where: { ...whereMov, tipo_movimiento: { naturaleza: 'E' } }, _sum: { monto: true } }),
      idComunero
        ? prisma.registroAporte.count({ where: { id_comunero: parseInt(idComunero), tipo_contribucion: 'pago' } })
        : Promise.resolve(0),
      idComunero
        ? prisma.deuda.aggregate({ where: { id_comunero: parseInt(idComunero), estado: 'pendiente' }, _sum: { monto_total: true }, _count: true })
        : Promise.resolve({ _sum: { monto_total: 0 }, _count: 0 }),
    ]);

    const ingresos = Number(totalIngresos._sum.monto || 0);
    const gastos = Number(totalGastos._sum.monto || 0);

    return {
      resumen: {
        total_ingresos: ingresos,
        total_gastos: gastos,
        saldo: ingresos - gastos,
      },
      comunero: idComunero
        ? {
            aportes_pagados: aportesPagados,
            deudas_pendientes: deudasPendientes._count || 0,
            monto_deudas_pendientes: Number(deudasPendientes._sum.monto_total || 0),
          }
        : null,
    };
  },

  async obtenerMovimientosRecientes(limite = 10) {
    return prisma.movimiento.findMany({
      where: { eliminado: false },
      include: { tipo_movimiento: true },
      orderBy: { fecha_movimiento: 'desc' },
      take: limite,
    });
  },

  async obtenerTendenciaMensual(filtros = {}) {
    const where = { eliminado: false };
    if (filtros.fecha_inicio) where.fecha_movimiento = { ...where.fecha_movimiento, gte: new Date(filtros.fecha_inicio) };
    if (filtros.fecha_fin) where.fecha_movimiento = { ...where.fecha_movimiento, lte: new Date(filtros.fecha_fin + 'T23:59:59') };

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
      if (m.tipo_movimiento?.naturaleza === 'I') meses[mes].ingresos += monto;
      else meses[mes].gastos += monto;
    }

    return Object.values(meses).map((m) => ({ ...m, saldo: m.ingresos - m.gastos }));
  },

  async obtenerDistribucion(filtros = {}, naturaleza) {
    const where = { eliminado: false, tipo_movimiento: { naturaleza } };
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

  async obtenerDeudasPorTipo() {
    const deudas = await prisma.deuda.findMany({
      where: { estado: 'pendiente' },
      include: { tipo_deuda: true, comunero: true },
    });

    const tipos = {};
    for (const d of deudas) {
      const nombre = d.tipo_deuda?.detalle || 'Sin tipo';
      if (!tipos[nombre]) tipos[nombre] = { tipo: nombre, total: 0, cantidad: 0, comuneros: new Set() };
      tipos[nombre].total += Number(d.monto_total);
      tipos[nombre].cantidad++;
      tipos[nombre].comuneros.add(d.id_comunero);
    }

    return Object.values(tipos).map((t) => ({ ...t, comuneros: t.comuneros.size }));
  },

  async obtenerSectores() {
    return prisma.sector.findMany({ orderBy: { nombre_sec: 'asc' } });
  },
};

export default servicioDashboard;
