import prisma from '../utils/prisma.js';

const servicioMisCuentas = {
  async obtenerResumen(idComunero) {
    const [aportes, deudasPendientes, deudasPagadas] = await Promise.all([
      prisma.registroAporte.findMany({
        where: { id_comunero: parseInt(idComunero), tipo_contribucion: 'pago' },
        include: { motivo_aporte: { include: { tipo_aporte: true } } },
        orderBy: { fecha_pago: 'desc' },
      }),
      prisma.deuda.aggregate({
        where: { id_comunero: parseInt(idComunero), estado: 'pendiente' },
        _sum: { monto_total: true },
        _count: true,
      }),
      prisma.deuda.aggregate({
        where: { id_comunero: parseInt(idComunero), estado: 'pagada' },
        _sum: { monto_total: true },
        _count: true,
      }),
    ]);

    return {
      aportes: {
        cantidad: aportes.length,
        total: aportes.reduce((s, a) => s + Number(a.monto || 0), 0),
        detalles: aportes.map((a) => ({
          id: a.id_registro_aporte,
          fecha: a.fecha_pago,
          motivo: a.motivo_aporte?.titulo,
          tipo: a.motivo_aporte?.tipo_aporte?.nombre_tipo_aporte,
          monto: Number(a.monto || 0),
          metodo_pago: a.metodo_pago,
        })),
      },
      deudas: {
        pendientes: {
          cantidad: deudasPendientes._count || 0,
          total: Number(deudasPendientes._sum.monto_total || 0),
        },
        pagadas: {
          cantidad: deudasPagadas._count || 0,
          total: Number(deudasPagadas._sum.monto_total || 0),
        },
      },
    };
  },

  async listarDeudas(idComunero, estado) {
    const where = { id_comunero: parseInt(idComunero) };
    if (estado && estado !== 'todos') where.estado = estado;

    return prisma.deuda.findMany({
      where,
      include: { tipo_deuda: true },
      orderBy: { fecha_creacion: 'desc' },
    });
  },
};

export default servicioMisCuentas;
