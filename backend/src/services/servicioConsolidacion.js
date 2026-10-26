import prisma from '../utils/prisma.js';

const servicioConsolidacion = {

  async listarPendientes(estado = 'pendientes') {
    const esPendiente = estado !== 'consolidados';
    const [multas, aportes] = await Promise.all([
      this._listarMultas(esPendiente),
      this._listarAportes(esPendiente),
    ]);
    return { multas, aportes };
  },

  _esDinero(r) {
    return (r.tipo_contribucion || '').toLowerCase() === 'dinero';
  },

  _monto(r) {
    return this._esDinero(r) ? Number(r.monto || 0) : 0;
  },

  async _listarMultas(esPendiente) {
    const where = esPendiente ? { estado: 'pagado' } : { estado: 'consolidado' };
    const registros = await prisma.t_multas.findMany({
      where,
      include: {
        t_tipos_multa: true,
        t_comuneros: {
          select: { nombres: true, apellidos: true, id_comunero: true, sector: { select: { nombre_sector: true } } },
        },
      },
    });

    const clave = (r) => `${r.id_tipo_multa}_${r.fecha_multa?.getFullYear() || new Date().getFullYear()}`;
    const grupos = {};

    for (const r of registros) {
      const k = clave(r);
      if (!grupos[k]) {
        grupos[k] = {
          tipo: 'multa',
          id_grupo: r.id_tipo_multa,
          anio: r.fecha_multa?.getFullYear() || new Date().getFullYear(),
          nombre: r.t_tipos_multa?.nombre_tipo_multa || 'Multa',
          cantidad: 0,
          total: 0,
          sectores: {},
          comuneros: [],
        };
      }
      const g = grupos[k];
      g.cantidad++;
      g.total += Number(r.monto);
      const sectorNombre = r.t_comuneros?.sector?.nombre_sector || 'Sin sector';
      if (!g.sectores[sectorNombre]) g.sectores[sectorNombre] = { nombre: sectorNombre, cantidad: 0, total: 0 };
      g.sectores[sectorNombre].cantidad++;
      g.sectores[sectorNombre].total += Number(r.monto);
      g.comuneros.push({
        id_comunero: r.id_comunero,
        nombre: `${r.t_comuneros?.nombres || ''} ${r.t_comuneros?.apellidos || ''}`.trim(),
        sector: sectorNombre,
        monto: Number(r.monto),
        tipo_contribucion: 'dinero',
        estado: r.estado,
      });
    }

    return Object.values(grupos).map((g) => ({
      ...g,
      sectores: Object.values(g.sectores),
      exceptuados: [],
    }));
  },

  async _listarAportes(esPendiente) {
    const whereBase = esPendiente
      ? { estado: 'pagado', consolidado: false }
      : { consolidado: true };

    const registros = await prisma.registroAporte.findMany({
      where: whereBase,
      include: {
        motivo_aporte: { select: { id_motivo_aporte: true, descripcion: true } },
        comunero: {
          select: { nombres: true, apellidos: true, id_comunero: true, sector: { select: { nombre_sector: true } } },
        },
      },
    });

    let exceptuados = [];
    if (esPendiente) {
      exceptuados = await prisma.registroAporte.findMany({
        where: { estado: 'exceptuado', consolidado: false },
        include: {
          motivo_aporte: { select: { id_motivo_aporte: true, descripcion: true } },
          comunero: {
            select: { nombres: true, apellidos: true, id_comunero: true, sector: { select: { nombre_sector: true } } },
          },
        },
      });
    }

    const clave = (r) => `${r.id_motivo_aporte}_${r.fecha_registro?.getFullYear() || new Date().getFullYear()}`;
    const grupos = {};

    for (const r of registros) {
      const k = clave(r);
      if (!grupos[k]) {
        grupos[k] = {
          tipo: 'aporte',
          id_grupo: r.id_motivo_aporte,
          anio: r.fecha_registro?.getFullYear() || new Date().getFullYear(),
          nombre: r.motivo_aporte?.descripcion || 'Aporte',
          cantidad: 0,
          total: 0,
          sectores: {},
          comuneros: [],
          exceptuados: [],
        };
      }
      const g = grupos[k];
      g.cantidad++;
      const montoValor = this._monto(r);
      g.total += montoValor;
      const sectorNombre = r.comunero?.sector?.nombre_sector || 'Sin sector';
      if (!g.sectores[sectorNombre]) g.sectores[sectorNombre] = { nombre: sectorNombre, cantidad: 0, total: 0 };
      g.sectores[sectorNombre].cantidad++;
      g.sectores[sectorNombre].total += montoValor;
      g.comuneros.push({
        id_comunero: r.id_comunero,
        nombre: `${r.comunero?.nombres || ''} ${r.comunero?.apellidos || ''}`.trim(),
        sector: sectorNombre,
        monto: Number(r.monto || 0),
        tipo_contribucion: r.tipo_contribucion || 'dinero',
        detalle: r.detalle,
        metodo_pago: r.metodo_pago,
        estado: r.estado,
      });
    }

    for (const r of exceptuados) {
      const k = clave(r);
      if (grupos[k]) {
        grupos[k].exceptuados.push({
          id_comunero: r.id_comunero,
          nombre: `${r.comunero?.nombres || ''} ${r.comunero?.apellidos || ''}`.trim(),
          sector: r.comunero?.sector?.nombre_sector || 'Sin sector',
          detalle: r.detalle || 'Exceptuado',
        });
      }
    }

    return Object.values(grupos).map((g) => ({
      ...g,
      sectores: Object.values(g.sectores),
    }));
  },

  async consolidarMultas(idTipoMulta, anio, usuarioId) {
    const pendientes = await prisma.t_multas.findMany({
      where: {
        estado: 'pagado',
        id_tipo_multa: parseInt(idTipoMulta),
        fecha_multa: {
          gte: new Date(parseInt(anio), 0, 1),
          lte: new Date(parseInt(anio), 11, 31),
        },
      },
      include: { t_tipos_multa: true },
    });

    if (pendientes.length === 0) throw new Error('No hay pagos pendientes de consolidar para este tipo y año');

    const total = pendientes.reduce((sum, m) => sum + Number(m.monto), 0);
    const nombreTipo = pendientes[0].t_tipos_multa?.nombre_tipo_multa || 'Multa';
    const detalle = `Multas ${nombreTipo} ${anio}`;

    const anioNum = parseInt(anio);
    let periodo = anioNum ? await prisma.periodoGestion.findUnique({ where: { anio: anioNum } }) : null;
    if (!periodo) {
      periodo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });
    }

    return prisma.$transaction(async (tx) => {
      let tipoMovimiento = await tx.tipoMovimiento.findFirst({
        where: { nombre_tipo_movimiento: 'Multas Comunitarias' },
      });
      if (!tipoMovimiento) {
        tipoMovimiento = await tx.tipoMovimiento.create({
          data: { nombre_tipo_movimiento: 'Multas Comunitarias', naturaleza: 'ingreso' },
        });
      }

      const movimiento = await tx.movimiento.create({
        data: {
          id_tipo_movimiento: tipoMovimiento.id_tipo_movimiento,
          monto: total,
          detalle,
          fecha_movimiento: new Date(),
          origen: 'online',
          consolidado: true,
          registrado_por: usuarioId,
          ...(periodo && { id_periodo_gestion: periodo.id_periodo_gestion }),
        },
      });

      await tx.t_multas.updateMany({
        where: { id_multa: { in: pendientes.map((m) => m.id_multa) } },
        data: { estado: 'consolidado', consolidado: true },
      });

      return {
        mensaje: `${pendientes.length} multas de ${nombreTipo} ${anio} consolidadas exitosamente`,
        cantidad: pendientes.length,
        monto_total: total,
        movimiento_id: movimiento.id_movimiento,
      };
    });
  },

  async consolidarAportes(idMotivoAporte, anio, usuarioId) {
    const pendientes = await prisma.registroAporte.findMany({
      where: {
        estado: 'pagado',
        consolidado: false,
        id_motivo_aporte: parseInt(idMotivoAporte),
        fecha_registro: {
          gte: new Date(parseInt(anio), 0, 1),
          lte: new Date(parseInt(anio), 11, 31),
        },
      },
      include: { motivo_aporte: true },
    });

    if (pendientes.length === 0) throw new Error('No hay aportes pendientes de consolidar para este motivo y año');

    const total = pendientes.reduce((sum, r) => {
      const esDinero = (r.tipo_contribucion || '').toLowerCase() === 'dinero';
      return sum + (esDinero ? Number(r.monto || 0) : 0);
    }, 0);
    const descripcion = pendientes[0].motivo_aporte?.descripcion || 'Aporte';
    const detalle = `Aporte ${descripcion} ${anio}`;

    const anioNum = parseInt(anio);
    let periodo = anioNum ? await prisma.periodoGestion.findUnique({ where: { anio: anioNum } }) : null;
    if (!periodo) {
      periodo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });
    }

    return prisma.$transaction(async (tx) => {
      let tipoMovimiento = await tx.tipoMovimiento.findFirst({
        where: { nombre_tipo_movimiento: 'Aportes económicos' },
      });
      if (!tipoMovimiento) {
        tipoMovimiento = await tx.tipoMovimiento.create({
          data: { nombre_tipo_movimiento: 'Aportes económicos', naturaleza: 'ingreso' },
        });
      }

      const movimiento = await tx.movimiento.create({
        data: {
          id_tipo_movimiento: tipoMovimiento.id_tipo_movimiento,
          monto: total,
          detalle,
          fecha_movimiento: new Date(),
          origen: 'online',
          consolidado: true,
          registrado_por: usuarioId,
          ...(periodo && { id_periodo_gestion: periodo.id_periodo_gestion }),
        },
      });

      await tx.registroAporte.updateMany({
        where: { id_registro_aporte: { in: pendientes.map((r) => r.id_registro_aporte) } },
        data: { consolidado: true, notificado: true },
      });

      return {
        mensaje: `${pendientes.length} aportes de ${descripcion} ${anio} consolidados exitosamente`,
        cantidad: pendientes.length,
        monto_total: total,
        movimiento_id: movimiento.id_movimiento,
      };
    });
  },
};

export default servicioConsolidacion;
