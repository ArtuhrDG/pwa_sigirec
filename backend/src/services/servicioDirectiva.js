import prisma from '../utils/prisma.js';
import servicioParametros from './servicioParametros.js';

const CARGOS = ['presidente', 'vicepresidente', 'secretario', 'tesorero', 'sindico'];

async function _asignarDirectivo(idUsuario, tx) {
  const rol = await (tx || prisma).rol.findFirst({
    where: { nombre_rol: { equals: 'directivo', mode: 'insensitive' } },
  });
  if (!rol) return;
  await (tx || prisma).usuarioRol.upsert({
    where: { id_usuario_id_rol: { id_usuario: idUsuario, id_rol: rol.id_rol } },
    update: { activo: true, fecha_revocacion: null, motivo_revocacion: null, revocado_por: null },
    create: { id_usuario: idUsuario, id_rol: rol.id_rol, activo: true },
  });
}

async function _revocarDirectivo(idUsuario, usuarioActualId, tx) {
  const rol = await (tx || prisma).rol.findFirst({
    where: { nombre_rol: { equals: 'directivo', mode: 'insensitive' } },
  });
  if (!rol) return;
  await (tx || prisma).usuarioRol.updateMany({
    where: { id_usuario: idUsuario, id_rol: rol.id_rol, activo: true },
    data: { activo: false, fecha_revocacion: new Date(), motivo_revocacion: 'Fin de periodo directivo', revocado_por: usuarioActualId },
  });
}

const servicioDirectiva = {
  async obtenerPeriodoActivo() {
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
    return periodo;
  },

  async obtenerDirectivaActual() {
    const periodo = await this.obtenerPeriodoActivo();
    const miembros = await prisma.directiva.findMany({
      where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
      include: {
        usuario: {
          select: {
            id_usuario: true,
            nombre_usuario: true,
            comunero: { select: { id_comunero: true, nombres: true, apellidos: true, cedula: true, sector: true } },
          },
        },
      },
    });

    const vocales = miembros.filter((d) => d.cargo === 'vocal');
    const directivos = miembros.filter((d) => CARGOS.includes(d.cargo));

    // Validar si el cierre de periodo administrativo está habilitado según parámetros
    const ahora = new Date();
    const mesPermitido = await servicioParametros.obtenerNumero('mes_inicio_cierre_periodo', 12);
    const diaPermitido = await servicioParametros.obtenerNumero('dia_inicio_cierre_periodo', 1);
    const mesActual = ahora.getMonth() + 1;
    const diaActual = ahora.getDate();

    const MESES_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const nombreMes = MESES_ES[(mesPermitido - 1)] || ('mes ' + mesPermitido);

    let cierreHabilitado = true;
    let motivoCierreInhabilitado = '';
    if (mesActual !== mesPermitido) {
      cierreHabilitado = false;
      motivoCierreInhabilitado = `El cierre de periodo solo está habilitado en ${nombreMes}.`;
    } else if (diaActual < diaPermitido) {
      cierreHabilitado = false;
      motivoCierreInhabilitado = `El cierre de periodo se habilita a partir del día ${diaPermitido} de ${nombreMes}.`;
    }

    return {
      periodo: periodo.anio,
      id_periodo: periodo.id_periodo_gestion,
      estado: periodo.estado,
      fecha_inicio: periodo.fecha_inicio,
      fecha_fin: periodo.fecha_fin,
      saldo_inicial: Number(periodo.saldo_inicial || 0),
      presidente: directivos.find((d) => d.cargo === 'presidente') || null,
      vicepresidente: directivos.find((d) => d.cargo === 'vicepresidente') || null,
      secretario: directivos.find((d) => d.cargo === 'secretario') || null,
      tesorero: directivos.find((d) => d.cargo === 'tesorero') || null,
      sindico: directivos.find((d) => d.cargo === 'sindico') || null,
      vocales,
      cierre_habilitado: cierreHabilitado,
      cierre_motivo_inhabilitado: motivoCierreInhabilitado,
      mes_cierre_permitido: mesPermitido,
      dia_cierre_permitido: diaPermitido,
    };
  },

  // Retorna comuneros con usuario activo para asignar cargos.
  // incluirDirectivos=false (reemplazo individual): excluye directivos activos.
  // incluirDirectivos=true  (cierre de periodo):    incluye todos, incluso directivos
  //   que pueden ser reelegidos en el mismo o diferente cargo.
  // Si sectorId se provee, filtra solo comuneros de ese sector.
  async listarCandidatosReemplazo(sectorId, incluirDirectivos = false) {
    let idsDirectivosActivos = [];
    if (!incluirDirectivos) {
      idsDirectivosActivos = await prisma.directiva.findMany({
        where: { activo: true },
        select: { id_usuario: true },
      }).then((rows) => rows.map((r) => r.id_usuario));
    }

    const where = { usuario: { isNot: null } };
    if (sectorId) where.id_sector = parseInt(sectorId);

    const comuneros = await prisma.comunero.findMany({
      where,
      include: {
        sector: true,
        usuario: {
          select: {
            id_usuario: true,
            nombre_usuario: true,
            estado: true,
          },
        },
      },
      orderBy: [{ apellidos: 'asc' }, { nombres: 'asc' }],
    });

    return comuneros
      .filter((c) => c.usuario && c.usuario.estado === 'activo' && !idsDirectivosActivos.includes(c.usuario.id_usuario))
      .map((c) => ({
        id_comunero: c.id_comunero,
        id_usuario: c.usuario.id_usuario,
        nombre_usuario: c.usuario.nombre_usuario,
        nombres: c.nombres,
        apellidos: c.apellidos,
        cedula: c.cedula,
        sector: c.sector ? { id_sector: c.sector.id_sector, nombre_sector: c.sector.nombre_sector } : null,
      }));
  },

  async reemplazarMiembro(idDirectiva, nuevoIdUsuario, motivo, usuarioActualId) {
    const directiva = await prisma.directiva.findUnique({ where: { id_directiva: parseInt(idDirectiva) } });
    if (!directiva) throw new Error('Miembro de directiva no encontrado');
    if (!directiva.activo) throw new Error('Este cargo ya no está activo');

    return prisma.$transaction(async (tx) => {
      // Finalizar cargo anterior
      await tx.directiva.update({
        where: { id_directiva: parseInt(idDirectiva) },
        data: { activo: false, fecha_finalizacion: new Date(), motivo_finalizacion: motivo, finalizado_por: usuarioActualId },
      });

      // Revocar rol directivo del miembro saliente si ya no tiene otros cargos activos
      const otrosCargos = await tx.directiva.count({
        where: { id_usuario: directiva.id_usuario, activo: true, id_directiva: { not: parseInt(idDirectiva) } },
      });
      if (otrosCargos === 0) {
        await _revocarDirectivo(directiva.id_usuario, usuarioActualId, tx);
      }

      // Si motivo es renuncia_voluntaria o decision_comunidad → generar multa
      if (motivo === 'renuncia_voluntaria' || motivo === 'decision_comunidad') {
        const monto = await servicioParametros.obtenerNumero('multa_incumplimiento_directivo', 10);
        const tipoMulta = await tx.t_tipos_multa.findFirst({
          where: { nombre_tipo_multa: { contains: 'incumplimiento', mode: 'insensitive' } },
        });
        if (tipoMulta) {
          // Need comunero id from the usuario
          const usuarioSaliente = await tx.usuario.findUnique({
            where: { id_usuario: directiva.id_usuario },
            select: { id_comunero: true },
          });
          if (usuarioSaliente?.id_comunero) {
            await tx.t_multas.create({
              data: {
                id_tipo_multa: tipoMulta.id_tipo_multa,
                id_comunero: usuarioSaliente.id_comunero,
                monto,
                motivo: `Incumplimiento de cargo directivo (${directiva.cargo}) - ${motivo === 'renuncia_voluntaria' ? 'Renuncia voluntaria' : 'Decisión de la comunidad'}`,
                estado: 'pendiente',
                fecha_multa: new Date(),
                registrado_por: usuarioActualId,
              },
            });
          }
        }
      }

      // Asignar nuevo miembro
      const nuevo = await tx.directiva.create({
        data: {
          id_periodo_gestion: directiva.id_periodo_gestion,
          id_usuario: parseInt(nuevoIdUsuario),
          cargo: directiva.cargo,
          activo: true,
        },
        include: {
          usuario: {
            select: { nombre_usuario: true, comunero: { select: { nombres: true, apellidos: true } } },
          },
        },
      });

      await _asignarDirectivo(parseInt(nuevoIdUsuario), tx);
      return { mensaje: `${directiva.cargo} reemplazado exitosamente`, nuevo };
    });
  },

  async asignarRoles(nuevosCargos, usuarioActualId) {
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

    const usuariosAsignados = new Set();
    const creados = [];
    for (const nc of nuevosCargos) {
      if (!nc.id_usuario) continue;
      const idUsuario = parseInt(nc.id_usuario);
      const d = await prisma.directiva.create({
        data: {
          id_periodo_gestion: periodo.id_periodo_gestion,
          id_usuario: idUsuario,
          cargo: nc.cargo,
          activo: true,
        },
      });
      creados.push(d);
      usuariosAsignados.add(idUsuario);
    }
    for (const idUsuario of usuariosAsignados) {
      await _asignarDirectivo(idUsuario, prisma);
    }
    return { mensaje: `${creados.length} cargo(s) asignado(s) exitosamente`, miembros: creados.length, periodo: periodo.anio };
  },

  async cerrarPeriodoAdministrativo(nuevosCargos, usuarioActualId, fechaInicio, fechaFin) {
    const ahora = new Date();

    // Leer mes y dia de inicio de cierre desde parametros del sistema (defecto: diciembre dia 1)
    const mesPermitido = await servicioParametros.obtenerNumero('mes_inicio_cierre_periodo', 12); // 1-12
    const diaPermitido = await servicioParametros.obtenerNumero('dia_inicio_cierre_periodo', 1);  // 1-31
    const mesActual = ahora.getMonth() + 1; // convertir de 0-11 a 1-12
    const diaActual = ahora.getDate();

    const MESES_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const nombreMes = MESES_ES[(mesPermitido - 1)] || ('mes ' + mesPermitido);

    if (mesActual !== mesPermitido) {
      throw new Error('El cierre del periodo administrativo solo esta habilitado en ' + nombreMes + '. Verifique los Parametros del Sistema.');
    }
    if (diaActual < diaPermitido) {
      throw new Error('El cierre del periodo administrativo se habilita a partir del dia ' + diaPermitido + ' de ' + nombreMes + '. Hoy es dia ' + diaActual + '.');
    }

    // Verificar consolidaciones pendientes
    const periodo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });
    let saldoFinal = 0;
    let anioPeriodoCerrado = null;

    if (periodo) {
      anioPeriodoCerrado = periodo.anio;
      const aportesSinConsolidar = await prisma.registroAporte.count({
        where: { estado: 'pagado', consolidado: false },
      });
      const multasSinConsolidar = await prisma.t_multas.count({
        where: { estado: 'pagado', consolidado: false },
      });
      if (aportesSinConsolidar > 0 || multasSinConsolidar > 0) {
        throw new Error(
          `Existen ${aportesSinConsolidar > 0 && multasSinConsolidar > 0 ? `${aportesSinConsolidar} aporte(s) y ${multasSinConsolidar} multa(s)` : aportesSinConsolidar > 0 ? `${aportesSinConsolidar} aporte(s)` : `${multasSinConsolidar} multa(s)`} sin consolidar. Consolide antes de cerrar el periodo.`
        );
      }

      // Calcular saldo final del periodo que se cierra
      const [totalIngresos, totalGastos] = await Promise.all([
        prisma.movimiento.aggregate({
          where: { id_periodo_gestion: periodo.id_periodo_gestion, estado: 'activo', tipo_movimiento: { naturaleza: { contains: 'ingreso', mode: 'insensitive' } } },
          _sum: { monto: true },
        }),
        prisma.movimiento.aggregate({
          where: { id_periodo_gestion: periodo.id_periodo_gestion, estado: 'activo', tipo_movimiento: { naturaleza: { contains: 'egreso', mode: 'insensitive' } } },
          _sum: { monto: true },
        }),
      ]);
      saldoFinal = Number(totalIngresos._sum.monto || 0) - Number(totalGastos._sum.monto || 0);
    }

    // Definir fechas y año del nuevo periodo
    const nuevoAnio = fechaInicio ? new Date(fechaInicio).getFullYear() : (periodo ? periodo.anio + 1 : ahora.getFullYear() + 1);
    const inicio = fechaInicio ? new Date(fechaInicio) : new Date(nuevoAnio, 0, 1);
    const fin = fechaFin ? new Date(fechaFin) : new Date(nuevoAnio, 11, 31);
    const saldoInicialNuevo = saldoFinal > 0 ? saldoFinal : 0;

    const miembrosActuales = periodo ? await prisma.directiva.findMany({
      where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
    }) : [];

    const usuariosAsignados = new Set();
    const creados = [];

    await prisma.$transaction(async (tx) => {
      if (periodo) {
        await tx.directiva.updateMany({
          where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
          data: { activo: false, fecha_finalizacion: new Date(), motivo_finalizacion: 'Cierre de periodo administrativo', finalizado_por: usuarioActualId },
        });
        for (const m of miembrosActuales) {
          await _revocarDirectivo(m.id_usuario, usuarioActualId, tx);
        }
        await tx.periodoGestion.update({
          where: { id_periodo_gestion: periodo.id_periodo_gestion },
          data: { estado: 'cerrado', saldo_final: saldoFinal, cerrado_por: usuarioActualId },
        });
      }

      const nuevoPeriodo = await tx.periodoGestion.create({
        data: {
          anio: nuevoAnio,
          fecha_inicio: inicio,
          fecha_fin: fin,
          saldo_inicial: saldoInicialNuevo,
          estado: 'activo',
        },
      });

      // Pasar como primer ingreso el saldo del periodo anterior
      if (saldoInicialNuevo > 0) {
        let tipoIngreso = await tx.tipoMovimiento.findFirst({
          where: { nombre_tipo_movimiento: { contains: 'Saldo Inicial', mode: 'insensitive' } },
        });
        if (!tipoIngreso) {
          tipoIngreso = await tx.tipoMovimiento.findFirst({
            where: { naturaleza: { contains: 'ingreso', mode: 'insensitive' } },
          });
        }
        if (tipoIngreso) {
          await tx.movimiento.create({
            data: {
              id_tipo_movimiento: tipoIngreso.id_tipo_movimiento,
              id_periodo_gestion: nuevoPeriodo.id_periodo_gestion,
              monto: saldoInicialNuevo,
              detalle: `Saldo inicial del periodo ${nuevoAnio}${anioPeriodoCerrado ? ` (cierre de ${anioPeriodoCerrado})` : ''}`,
              fecha_movimiento: inicio,
              registrado_por: usuarioActualId || 1,
            },
          });
        }
      }

      // Asignar nuevos directivos
      for (const nc of nuevosCargos) {
        if (!nc.id_usuario) continue;
        const idUsuario = parseInt(nc.id_usuario);
        const d = await tx.directiva.create({
          data: {
            id_periodo_gestion: nuevoPeriodo.id_periodo_gestion,
            id_usuario: idUsuario,
            cargo: nc.cargo,
            activo: true,
          },
        });
        creados.push(d);
        usuariosAsignados.add(idUsuario);
      }
    });

    for (const idUsuario of usuariosAsignados) {
      await _asignarDirectivo(idUsuario, prisma);
    }

    return { mensaje: `Periodo ${nuevoAnio} creado exitosamente con nueva directiva`, miembros: creados.length, periodo: nuevoAnio, saldo_inicial: saldoInicialNuevo };
  },

  async cerrarPeriodo(usuarioActualId) {
    const periodo = await prisma.periodoGestion.findFirst({ where: { estado: 'activo' } });
    if (!periodo) throw new Error('No hay un periodo activo');

    const [totalIngresos, totalGastos] = await Promise.all([
      prisma.movimiento.aggregate({
        where: { id_periodo_gestion: periodo.id_periodo_gestion, estado: 'activo', tipo_movimiento: { naturaleza: { contains: 'ingreso', mode: 'insensitive' } } },
        _sum: { monto: true },
      }),
      prisma.movimiento.aggregate({
        where: { id_periodo_gestion: periodo.id_periodo_gestion, estado: 'activo', tipo_movimiento: { naturaleza: { contains: 'egreso', mode: 'insensitive' } } },
        _sum: { monto: true },
      }),
    ]);
    const saldoFinal = Number(totalIngresos._sum.monto || 0) - Number(totalGastos._sum.monto || 0);

    const miembrosActuales = await prisma.directiva.findMany({
      where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
    });

    return prisma.$transaction(async (tx) => {
      await tx.directiva.updateMany({
        where: { id_periodo_gestion: periodo.id_periodo_gestion, activo: true },
        data: { activo: false, fecha_finalizacion: new Date(), motivo_finalizacion: 'Cierre de periodo', finalizado_por: usuarioActualId },
      });
      for (const m of miembrosActuales) {
        await _revocarDirectivo(m.id_usuario, usuarioActualId, tx);
      }
      await tx.periodoGestion.update({
        where: { id_periodo_gestion: periodo.id_periodo_gestion },
        data: { estado: 'cerrado', saldo_final: saldoFinal, cerrado_por: usuarioActualId },
      });

      const nuevoAnio = periodo.anio + 1;
      const nuevoPeriodo = await tx.periodoGestion.create({
        data: {
          anio: nuevoAnio,
          fecha_inicio: new Date(nuevoAnio, 0, 1),
          fecha_fin: new Date(nuevoAnio, 11, 31),
          saldo_inicial: saldoFinal,
          estado: 'activo',
        },
      });

      if (saldoFinal > 0) {
        const tipoIngreso = await tx.tipoMovimiento.findFirst({
          where: { naturaleza: { contains: 'ingreso', mode: 'insensitive' } },
        });
        if (tipoIngreso) {
          await tx.movimiento.create({
            data: {
              id_tipo_movimiento: tipoIngreso.id_tipo_movimiento,
              id_periodo_gestion: nuevoPeriodo.id_periodo_gestion,
              monto: saldoFinal,
              detalle: `Saldo inicial del periodo ${nuevoAnio} (cierre de ${periodo.anio})`,
              fecha_movimiento: new Date(nuevoAnio, 0, 1),
              registrado_por: usuarioActualId,
            },
          });
        }
      }
      return { mensaje: `Periodo ${periodo.anio} cerrado exitosamente. Nuevo periodo ${nuevoAnio} iniciado.`, saldo_final: saldoFinal };
    });
  },

  async listarHistorialPeriodos() {
    const periodos = await prisma.periodoGestion.findMany({
      orderBy: { anio: 'desc' },
      include: {
        usuario_cierre: { select: { nombre_usuario: true } },
      },
    });

    const idsPeriodos = periodos.map((p) => p.id_periodo_gestion);
    const directivas = idsPeriodos.length > 0 ? await prisma.directiva.findMany({
      where: { id_periodo_gestion: { in: idsPeriodos }, activo: false },
      include: {
        usuario: {
          select: {
            nombre_usuario: true,
            comunero: { select: { nombres: true, apellidos: true } },
          },
        },
        usuario_finalizador: { select: { nombre_usuario: true } },
      },
    }) : [];

    const dirPorPeriodo = {};
    for (const d of directivas) {
      const id = d.id_periodo_gestion;
      if (!dirPorPeriodo[id]) dirPorPeriodo[id] = [];
      dirPorPeriodo[id].push(d);
    }

    return periodos.map((p) => ({
      id_periodo_gestion: p.id_periodo_gestion,
      anio: p.anio,
      fecha_inicio: p.fecha_inicio,
      fecha_fin: p.fecha_fin,
      saldo_inicial: Number(p.saldo_inicial || 0),
      saldo_final: p.saldo_final ? Number(p.saldo_final) : null,
      estado: p.estado,
      cerrado_por: p.usuario_cierre?.nombre_usuario || null,
      miembros: (dirPorPeriodo[p.id_periodo_gestion] || []).map((d) => ({
        cargo: d.cargo,
        usuario: d.usuario?.nombre_usuario || 'Desconocido',
        nombre: d.usuario?.comunero ? `${d.usuario.comunero.nombres} ${d.usuario.comunero.apellidos}` : 'N/A',
        fecha_finalizacion: d.fecha_finalizacion,
        motivo_finalizacion: d.motivo_finalizacion,
      })),
    }));
  },
};

export default servicioDirectiva;
