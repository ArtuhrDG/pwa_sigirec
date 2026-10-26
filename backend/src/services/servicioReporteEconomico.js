import prisma from '../utils/prisma.js';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function mesNombre(fecha) {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  return MESES[d.getMonth()];
}

function esIngreso(tipo) {
  return (tipo?.naturaleza || '').trim().toLowerCase() === 'ingreso';
}

function esDinero(r) {
  return (r.tipo_contribucion || '').toLowerCase() === 'dinero';
}

const servicioReporteEconomico = {
  async obtenerDatosReporte({ anio, tipo, fecha_inicio, fecha_fin } = {}) {
    const anioNum = parseInt(anio) || new Date().getFullYear();

    const periodoActual = await prisma.periodoGestion.findUnique({
      where: { anio: anioNum },
    });

    if (!periodoActual) {
      throw new Error(`No existe periodo de gestión para el año ${anioNum}`);
    }

    // Verificar consolidaciones pendientes (aportes y multas cobrados pero no consolidados)
    const [aportesNoConsolidados, multasNoConsolidadas] = await Promise.all([
      prisma.registroAporte.count({
        where: { estado: { in: ['pagado', 'exceptuado'] }, consolidado: false },
      }),
      prisma.t_multas.count({
        where: { estado: 'pagado', consolidado: false },
      }),
    ]);
    const totalPendientes = aportesNoConsolidados + multasNoConsolidadas;
    if (totalPendientes > 0) {
      throw new Error(
        `Existen ${totalPendientes} pago(s) registrado(s) sin consolidar (${aportesNoConsolidados} aporte(s), ${multasNoConsolidadas} multa(s)). Consolide antes de generar el informe.`
      );
    }

    // Calcular rango de fechas según tipo
    let fechaInicio, fechaFin;
    if (tipo === 'personalizado' && fecha_inicio && fecha_fin) {
      fechaInicio = new Date(fecha_inicio);
      fechaFin = new Date(fecha_fin);
    } else if (tipo === 'trimestre') {
      fechaFin = new Date();
      fechaInicio = new Date();
      fechaInicio.setMonth(fechaInicio.getMonth() - 3);
    } else if (tipo === 'mensual') {
      fechaFin = new Date();
      fechaInicio = new Date(fechaFin.getFullYear(), fechaFin.getMonth(), 1);
    } else {
      // anual (default)
      fechaInicio = periodoActual.fecha_inicio;
      fechaFin = periodoActual.fecha_fin;
    }

    const periodoAnterior = await prisma.periodoGestion.findUnique({
      where: { anio: anioNum - 1 },
    });

    const sectores = await prisma.sector.findMany({
      orderBy: { nombre_sector: 'asc' },
    });

    const [
      movimientos,
      aportesPagados,
      multasPagadas,
      pendientesAportes,
      pendientesMultas,
    ] = await Promise.all([
      prisma.movimiento.findMany({
        where: {
          id_periodo_gestion: periodoActual.id_periodo_gestion,
          estado: 'activo',
          OR: [
            {
              fecha_movimiento: { gte: fechaInicio, lte: fechaFin },
            },
            {
              fecha_movimiento: null,
              fecha_creacion: { gte: fechaInicio, lte: fechaFin },
            },
          ],
        },
        include: { tipo_movimiento: true },
        orderBy: { fecha_movimiento: 'asc' },
      }),
      prisma.registroAporte.findMany({
        where: {
          estado: 'pagado',
          OR: [
            {
              fecha_registro: { gte: fechaInicio, lte: fechaFin },
            },
            {
              fecha_registro: null,
              fecha_sincronizacion: { gte: fechaInicio, lte: fechaFin },
            },
          ],
        },
        include: {
          motivo_aporte: { include: { tipo_aporte: true } },
          comunero: { include: { sector: true } },
        },
        orderBy: { fecha_registro: 'asc' },
      }),
      prisma.t_multas.findMany({
        where: {
          estado: { in: ['pagado', 'consolidado'] },
          OR: [
            {
              fecha_pago: { gte: fechaInicio, lte: fechaFin },
            },
            {
              fecha_pago: null,
              fecha_multa: { gte: fechaInicio, lte: fechaFin },
            },
          ],
        },
        include: {
          t_tipos_multa: true,
          t_comuneros: { include: { sector: true } },
        },
        orderBy: { fecha_multa: 'asc' },
      }),
      prisma.registroAporte.findMany({
        where: { estado: 'pendiente' },
        include: {
          motivo_aporte: { include: { tipo_aporte: true } },
          comunero: { include: { sector: true } },
        },
        orderBy: { fecha_registro: 'asc' },
      }),
      prisma.t_multas.findMany({
        where: { estado: 'pendiente' },
        include: {
          t_tipos_multa: true,
          t_comuneros: { include: { sector: true } },
        },
        orderBy: { fecha_multa: 'asc' },
      }),
    ]);

    // --- Resumen gestión anterior ---
    let resumenGestionAnterior = null;
    if (periodoAnterior) {
      const antWhere = { id_periodo_gestion: periodoAnterior.id_periodo_gestion, estado: 'activo' };
      const [ingAnt, egAnt] = await Promise.all([
        prisma.movimiento.aggregate({
          where: { ...antWhere, tipo_movimiento: { naturaleza: { contains: 'ingreso', mode: 'insensitive' } } },
          _sum: { monto: true },
        }),
        prisma.movimiento.aggregate({
          where: { ...antWhere, tipo_movimiento: { naturaleza: { contains: 'egreso', mode: 'insensitive' } } },
          _sum: { monto: true },
        }),
      ]);
      const totalIng = Number(ingAnt._sum.monto || 0);
      const totalEg = Number(egAnt._sum.monto || 0);
      resumenGestionAnterior = {
        anio: periodoAnterior.anio,
        saldo_inicial: Number(periodoAnterior.saldo_inicial || 0),
        total_ingresos: totalIng,
        total_egresos: totalEg,
        saldo_final: Number(periodoAnterior.saldo_inicial || 0) + totalIng - totalEg,
      };
    }

    // --- Movimientos por mes ---
    const movsPorMes = {};
    for (const m of movimientos) {
      const key = `${m.fecha_movimiento.getFullYear()}-${String(m.fecha_movimiento.getMonth() + 1).padStart(2, '0')}`;
      if (!movsPorMes[key]) movsPorMes[key] = { mes: mesNombre(m.fecha_movimiento), key, ingresos: [], egresos: [] };
      if (esIngreso(m.tipo_movimiento)) {
        movsPorMes[key].ingresos.push({
          tipo: m.tipo_movimiento.nombre_tipo_movimiento,
          detalle: m.detalle || '-',
          monto: Number(m.monto),
          fecha: m.fecha_movimiento,
        });
      } else {
        movsPorMes[key].egresos.push({
          tipo: m.tipo_movimiento.nombre_tipo_movimiento,
          detalle: m.detalle || '-',
          monto: Number(m.monto),
          fecha: m.fecha_movimiento,
        });
      }
    }

    const movimientosPorMes = Object.keys(movsPorMes).sort().map((key) => {
      const grupo = movsPorMes[key];
      const totalIng = grupo.ingresos.reduce((s, i) => s + i.monto, 0);
      const totalEg = grupo.egresos.reduce((s, e) => s + e.monto, 0);
      return {
        ...grupo,
        total_ingresos: totalIng,
        total_egresos: totalEg,
        balance: totalIng - totalEg,
      };
    });

    // --- Balance anual ---
    const balanceAnual = Object.keys(movsPorMes).sort().map((key) => {
      const grupo = movsPorMes[key];
      const totalIng = grupo.ingresos.reduce((s, i) => s + i.monto, 0);
      const totalEg = grupo.egresos.reduce((s, e) => s + e.monto, 0);
      return {
        mes: grupo.mes,
        ingresos: totalIng,
        egresos: totalEg,
        saldo: totalIng - totalEg,
      };
    });

    // Grupo: totales anuales
    const totalAnualIng = balanceAnual.reduce((s, m) => s + m.ingresos, 0);
    const totalAnualEg = balanceAnual.reduce((s, m) => s + m.egresos, 0);

    // --- Aportes por tipo_aporte y sector ---
    const aportesGrouped = {};
    for (const a of aportesPagados) {
      const tipoAporte = a.motivo_aporte?.tipo_aporte?.nombre_tipo_aporte || 'Sin tipo';
      const motivoDesc = a.motivo_aporte?.descripcion || 'Sin motivo';
      const sectorNombre = a.comunero?.sector?.nombre_sector || 'Sin sector';
      const key = tipoAporte;
      if (!aportesGrouped[key]) aportesGrouped[key] = { tipo: tipoAporte, sectores: {}, comunerosTotal: 0, montoTotal: 0 };
      if (!aportesGrouped[key].sectores[sectorNombre]) {
        aportesGrouped[key].sectores[sectorNombre] = { nombre: sectorNombre, comuneros: [], totalMonetario: 0 };
      }
      aportesGrouped[key].sectores[sectorNombre].comuneros.push({
        id_comunero: a.id_comunero,
        comunero: `${a.comunero.nombres} ${a.comunero.apellidos}`,
        motivo: motivoDesc,
        tipo_contribucion: a.tipo_contribucion || 'dinero',
        monto: Number(a.monto || 0),
        detalle: a.detalle || '-',
        fecha: a.fecha_registro,
      });
      aportesGrouped[key].sectores[sectorNombre].totalMonetario += esDinero(a) ? Number(a.monto || 0) : 0;
      aportesGrouped[key].comunerosTotal++;
      aportesGrouped[key].montoTotal += esDinero(a) ? Number(a.monto || 0) : 0;
    }

    const aportes = Object.values(aportesGrouped).map((g) => ({
      ...g,
      sectores: Object.values(g.sectores).sort((a, b) => a.nombre.localeCompare(b.nombre)),
    }));

    // Balance aportes: filas = tipo_aporte, columnas = sector
    const todosTiposAporte = [...new Set(Object.keys(aportesGrouped))].sort();
    const todosSectoresAporte = [...new Set(aportesPagados.map((a) => a.comunero?.sector?.nombre_sector || 'Sin sector'))].sort();
    const balanceAportes = todosTiposAporte.map((tipo) => {
      const filaSectores = {};
      for (const sec of todosSectoresAporte) {
        filaSectores[sec] = aportesGrouped[tipo]?.sectores[sec]?.totalMonetario || 0;
      }
      const total = Object.values(filaSectores).reduce((s, v) => s + v, 0);
      return { tipo, sectores: filaSectores, total };
    });

    // Si no hay aportes de un tipo en ningún sector, no aparece
    // Pero mostramos todos los tipos que tengan al menos 1 registro
    // Ya filtramos arriba porque solo iteramos aportesPagados

    // --- Multas por tipo y sector ---
    const multasGrouped = {};
    for (const m of multasPagadas) {
      const tipoMulta = m.t_tipos_multa?.nombre_tipo_multa || 'Sin tipo';
      const sectorNombre = m.t_comuneros?.sector?.nombre_sector || 'Sin sector';
      if (!multasGrouped[tipoMulta]) multasGrouped[tipoMulta] = { tipo: tipoMulta, sectores: {}, totalGeneral: 0 };
      if (!multasGrouped[tipoMulta].sectores[sectorNombre]) {
        multasGrouped[tipoMulta].sectores[sectorNombre] = { nombre: sectorNombre, comuneros: [], total: 0 };
      }
      multasGrouped[tipoMulta].sectores[sectorNombre].comuneros.push({
        id_comunero: m.id_comunero,
        comunero: `${m.t_comuneros.nombres} ${m.t_comuneros.apellidos}`,
        monto: Number(m.monto),
        motivo: m.motivo || '-',
        fecha: m.fecha_multa,
      });
      multasGrouped[tipoMulta].sectores[sectorNombre].total += Number(m.monto);
      multasGrouped[tipoMulta].totalGeneral += Number(m.monto);
    }

    const multas = Object.values(multasGrouped).map((g) => ({
      ...g,
      sectores: Object.values(g.sectores).sort((a, b) => a.nombre.localeCompare(b.nombre)),
    }));

    // Balance multas
    const todosTiposMulta = [...new Set(Object.keys(multasGrouped))].sort();
    const todosSectoresMulta = [...new Set(multasPagadas.map((m) => m.t_comuneros?.sector?.nombre_sector || 'Sin sector'))].sort();
    const balanceMultas = todosTiposMulta.map((tipo) => {
      const filaSectores = {};
      for (const sec of todosSectoresMulta) {
        filaSectores[sec] = multasGrouped[tipo]?.sectores[sec]?.total || 0;
      }
      const total = Object.values(filaSectores).reduce((s, v) => s + v, 0);
      return { tipo, sectores: filaSectores, total };
    });

    // --- Cuentas por cobrar ---
    const cuentasPorCobrar = {};
    const addPendiente = (comunero, tipo, detalle, monto) => {
      const sector = comunero?.sector?.nombre_sector || 'Sin sector';
      if (!cuentasPorCobrar[sector]) cuentasPorCobrar[sector] = { nombre: sector, comuneros: {}, totalAportes: 0, totalMultas: 0 };
      const nombreCom = `${comunero.nombres} ${comunero.apellidos}`;
      if (!cuentasPorCobrar[sector].comuneros[nombreCom]) {
        cuentasPorCobrar[sector].comuneros[nombreCom] = {
          comunero: nombreCom,
          aportes_pendientes: [],
          multas_pendientes: [],
          total: 0,
        };
      }
      if (tipo === 'aporte') {
        cuentasPorCobrar[sector].comuneros[nombreCom].aportes_pendientes.push({ detalle, monto: Number(monto || 0) });
        cuentasPorCobrar[sector].totalAportes += Number(monto || 0);
      } else {
        cuentasPorCobrar[sector].comuneros[nombreCom].multas_pendientes.push({ detalle, monto: Number(monto || 0) });
        cuentasPorCobrar[sector].totalMultas += Number(monto || 0);
      }
      cuentasPorCobrar[sector].comuneros[nombreCom].total += Number(monto || 0);
    };

    for (const a of pendientesAportes) {
      // Si el registro pendiente no tiene monto propio, se usa el monto_base del motivo de aporte
      const montoRegistro = a.monto != null ? Number(a.monto) : null;
      const montoBase = a.motivo_aporte?.monto_base != null ? Number(a.motivo_aporte.monto_base) : 0;
      // Los registros pendientes no tienen tipo_contribucion asignado aun; se asume 'dinero' por defecto
      const esDineroODefault = (a.tipo_contribucion || 'dinero').toLowerCase() === 'dinero';
      const monto = esDineroODefault ? (montoRegistro ?? montoBase) : 0;
      addPendiente(a.comunero, 'aporte', a.motivo_aporte?.descripcion || 'Aporte', monto);
    }
    for (const m of pendientesMultas) {
      // Combinar tipo + motivo especifico para mayor claridad en el informe
      const tipoMulta = m.t_tipos_multa?.nombre_tipo_multa || 'Multa';
      const motivoDetalle = m.motivo ? (tipoMulta + ': ' + m.motivo) : tipoMulta;
      addPendiente(m.t_comuneros, 'multa', motivoDetalle, Number(m.monto));
    }

    const cuentasPorCobrarList = Object.values(cuentasPorCobrar).map((s) => ({
      ...s,
      comuneros: Object.values(s.comuneros).sort((a, b) => a.comunero.localeCompare(b.comunero)),
      total_sector: Object.values(s.comuneros).reduce((sum, c) => sum + c.total, 0),
    }));

    const balanceCuentasPorCobrar = cuentasPorCobrarList.map((s) => ({
      sector: s.nombre,
      total_aportes: s.totalAportes,
      total_multas: s.totalMultas,
      total: s.totalAportes + s.totalMultas,
    }));

    return {
      comunidad: {
        nombre: 'Comunidad San Antonio',
        parroquia: 'San Luis',
        canton: 'Riobamba',
        provincia: 'Chimborazo',
        direccion: 'Vía Riobamba - Macas',
        total_sectores: sectores.length,
      },
      periodo_actual: {
        anio: periodoActual.anio,
        fecha_inicio: periodoActual.fecha_inicio,
        fecha_fin: periodoActual.fecha_fin,
        saldo_inicial: Number(periodoActual.saldo_inicial || 0),
      },
      resumen_gestion_anterior: resumenGestionAnterior,
      movimientos_por_mes: movimientosPorMes,
      balance_anual: {
        meses: balanceAnual,
        total_ingresos: totalAnualIng,
        total_egresos: totalAnualEg,
        saldo_final: totalAnualIng - totalAnualEg,
      },
      aportes,
      balance_aportes: balanceAportes,
      multas,
      balance_multas: balanceMultas,
      cuentas_por_cobrar: cuentasPorCobrarList,
      balance_cuentas_por_cobrar: balanceCuentasPorCobrar,
    };
  },
};

export default servicioReporteEconomico;
