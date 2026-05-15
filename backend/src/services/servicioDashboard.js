import prisma from '../utils/prisma.js';

const servicioDashboard = {
  async obtenerDashboard(idComunero) {
    const whereMov = { eliminado: false };

    const [totalIngresos, totalGastos, aportesPagados, deudasPendientes, periodos] = await Promise.all([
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
};

export default servicioDashboard;
