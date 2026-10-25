import prisma from '../utils/prisma.js';

const servicioMisCuentas = {
  async obtenerResumen(idComunero) {
    const [aportes, multasPendientes, multasCompletadas] = await Promise.all([
      prisma.registroAporte.findMany({
        where: { id_comunero: parseInt(idComunero) },
        include: {
          motivo_aporte: { include: { tipo_aporte: true } },
          usuario: { select: { nombre_usuario: true } },
        },
        orderBy: { fecha_registro: { sort: 'desc', nulls: 'last' } },
      }),
      prisma.t_multas.count({
        where: { id_comunero: parseInt(idComunero), estado: 'pendiente' },
      }),
      prisma.t_multas.count({
        where: { id_comunero: parseInt(idComunero), estado: { in: ['pagado', 'consolidado'] } },
      }),
    ]);

    const esDinero = (r) => (r.tipo_contribucion || '').toLowerCase() === 'dinero';
    const aportesPagados = aportes.filter((a) => a.estado === 'pagado');
    const aportesPendientes = aportes.filter((a) => a.estado === 'pendiente');
    const aportesExceptuados = aportes.filter((a) => a.estado === 'exceptuado');
    const aportesPagadosDinero = aportesPagados.filter(esDinero);
    const aportesPagadosMaterial = aportesPagados.filter((a) => !esDinero(a));

    return {
      aportes: {
        cantidad: aportes.length,
        pagados: {
          cantidad: aportesPagados.length,
          dinero: aportesPagadosDinero.length,
          total_dinero: aportesPagadosDinero.reduce((s, a) => s + Number(a.monto || 0), 0),
          material: aportesPagadosMaterial.length,
        },
        pendientes: { cantidad: aportesPendientes.length, total: aportesPendientes.reduce((s, a) => s + Number(a.monto || 0), 0) },
        exceptuados: { cantidad: aportesExceptuados.length, total: aportesExceptuados.reduce((s, a) => s + Number(a.monto || 0), 0) },
      },
      multas: {
        pendientes: multasPendientes,
        completadas: multasCompletadas,
      },
    };
  },

  async listarAportes(idComunero, estado) {
    const where = { id_comunero: parseInt(idComunero) };
    if (estado && estado !== 'todos') {
      if (estado === 'pendientes') where.estado = 'pendiente';
      else if (estado === 'completados') where.estado = { in: ['pagado', 'exceptuado'] };
    }

    const registros = await prisma.registroAporte.findMany({
      where,
      include: {
        motivo_aporte: { include: { tipo_aporte: true } },
        usuario: {
          select: {
            nombre_usuario: true,
            comunero: { select: { nombres: true, apellidos: true } },
          },
        },
      },
      orderBy: { fecha_registro: { sort: 'desc', nulls: 'last' } },
    });

    return registros.map((r) => ({
      id: r.id_registro_aporte,
      id_motivo_aporte: r.id_motivo_aporte,
      motivo: r.motivo_aporte?.descripcion || 'Sin motivo',
      tipo_aporte: r.motivo_aporte?.tipo_aporte?.nombre_tipo_aporte || '-',
      monto: Number(r.monto || 0),
      estado: r.estado,
      tipo_contribucion: r.tipo_contribucion,
      metodo_pago: r.metodo_pago,
      detalle: r.detalle,
      fecha_registro: r.fecha_registro,
      registrado_por: r.usuario?.comunero
        ? `${r.usuario.comunero.nombres} ${r.usuario.comunero.apellidos}`
        : r.usuario?.nombre_usuario || null,
    }));
  },

  async listarMultas(idComunero, estado) {
    const where = { id_comunero: parseInt(idComunero) };
    if (estado && estado !== 'todos') {
      if (estado === 'pendientes') where.estado = 'pendiente';
      else if (estado === 'completados') where.estado = { in: ['pagado', 'consolidado', 'exceptuado'] };
    }

    const multas = await prisma.t_multas.findMany({
      where,
      include: {
        t_tipos_multa: true,
        t_usuarios: {
          select: {
            nombre_usuario: true,
            comunero: { select: { nombres: true, apellidos: true } },
          },
        },
      },
      orderBy: { fecha_multa: 'desc' },
    });

    return multas.map((m) => ({
      id: m.id_multa,
      tipo_multa: m.t_tipos_multa?.nombre_tipo_multa || '-',
      motivo: m.motivo,
      monto: Number(m.monto),
      estado: m.estado,
      fecha_multa: m.fecha_multa,
      registrado_por: m.t_usuarios?.comunero
        ? `${m.t_usuarios.comunero.nombres} ${m.t_usuarios.comunero.apellidos}`
        : m.t_usuarios?.nombre_usuario || null,
    }));
  },
};

export default servicioMisCuentas;
