import prisma from '../utils/prisma.js';
import notificaciones from './servicioNotificaciones.js';
import { validarFechaPeriodoActivo } from '../utils/validadorFecha.js';

function normalizar(texto) {
  if (!texto) return '';
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const servicioMultas = {
  async listarTiposMulta() {
    return prisma.t_tipos_multa.findMany({ orderBy: { nombre_tipo_multa: 'asc' } });
  },

  async listarMultas(filtros = {}) {
    const { estado, id_comunero, id_sector, busqueda, id_tipo_multa } = filtros;
    const where = {};

    if (estado) where.estado = estado;
    if (id_comunero) where.id_comunero = parseInt(id_comunero);
    if (id_sector) where.t_comuneros = { id_sector: parseInt(id_sector) };
    if (id_tipo_multa) where.id_tipo_multa = parseInt(id_tipo_multa);

    const terminoBusqueda = busqueda?.trim();
    if (terminoBusqueda) {
      const terminoNorm = normalizar(terminoBusqueda);
      where.OR = [
        { motivo: { contains: terminoBusqueda, mode: 'insensitive' } },
        { t_comuneros: { nombres: { contains: terminoBusqueda, mode: 'insensitive' } } },
        { t_comuneros: { apellidos: { contains: terminoBusqueda, mode: 'insensitive' } } },
        ...(terminoNorm !== terminoBusqueda.toLowerCase() ? [
          { motivo: { contains: terminoNorm, mode: 'insensitive' } },
          { t_comuneros: { nombres: { contains: terminoNorm, mode: 'insensitive' } } },
          { t_comuneros: { apellidos: { contains: terminoNorm, mode: 'insensitive' } } },
        ] : []),
      ];
    }

    const multas = await prisma.t_multas.findMany({
      where,
      include: {
        t_tipos_multa: true,
        t_comuneros: { include: { sector: true } },
        t_usuarios: { select: { nombre_usuario: true } },
      },
      orderBy: { fecha_multa: 'desc' },
    });

    if (terminoBusqueda) {
      const busqNorm = normalizar(terminoBusqueda);
      return multas.filter((m) =>
        normalizar(m.motivo).includes(busqNorm) ||
        normalizar(m.t_comuneros?.nombres).includes(busqNorm) ||
        normalizar(m.t_comuneros?.apellidos).includes(busqNorm) ||
        normalizar(`${m.t_comuneros?.nombres} ${m.t_comuneros?.apellidos}`).includes(busqNorm)
      );
    }

    return multas;
  },

  async obtenerMulta(id) {
    const multa = await prisma.t_multas.findUnique({
      where: { id_multa: parseInt(id) },
      include: {
        t_tipos_multa: true,
        t_comuneros: { include: { sector: true } },
        t_usuarios: { select: { nombre_usuario: true } },
      },
    });
    if (!multa) throw new Error('Multa no encontrada');
    return multa;
  },

  async crearMulta(datos, usuarioId, cargoUsuario) {
    const { id_tipo_multa, id_comunero, monto, motivo, fecha_multa } = datos;

    if (parseFloat(monto) <= 0) throw new Error('El monto debe ser mayor a cero');

    // Secretario solo Inasistencia a reuniones
    if (cargoUsuario === 'secretario') {
      const tipoMulta = await prisma.t_tipos_multa.findFirst({
        where: { nombre_tipo_multa: { contains: 'Inasistencia a reuniones', mode: 'insensitive' } },
      });
      if (!tipoMulta || parseInt(id_tipo_multa) !== tipoMulta.id_tipo_multa) {
        throw new Error('El secretario solo puede registrar multas por inasistencia a reuniones');
      }
    }

    const comunero = await prisma.comunero.findUnique({ where: { id_comunero: parseInt(id_comunero) } });
    if (!comunero) throw new Error('Comunero no encontrado');

    // Validar que la fecha pertenece al año del periodo activo
    await validarFechaPeriodoActivo(fecha_multa, 'La fecha de la multa');

    const multaCreada = await prisma.t_multas.create({
      data: {
        id_tipo_multa: parseInt(id_tipo_multa),
        id_comunero: parseInt(id_comunero),
        monto: parseFloat(monto),
        motivo: motivo?.trim() || null,
        fecha_multa: fecha_multa ? new Date(fecha_multa) : undefined,
        creado_por: usuarioId,
      },
      include: {
        t_tipos_multa: true,
        t_comuneros: { include: { sector: true } },
      },
    });

    notificaciones.notificarAComunero(
      multaCreada.id_comunero,
      'Nueva multa registrada',
      `Se ha registrado una multa por ${multaCreada.t_tipos_multa?.nombre_tipo_multa || 'multa'} por $${Number(multaCreada.monto).toFixed(2)}.`,
      '/mis-cuentas'
    ).catch(() => {});

    return multaCreada;
  },

  async crearMultaMasivo(datos, usuarioId, cargoUsuario) {
    const { id_tipo_multa, ids_comuneros, monto, motivo, fecha_multa } = datos;

    if (!id_tipo_multa || !ids_comuneros || !ids_comuneros.length || parseFloat(monto) <= 0) {
      throw new Error('Tipo de multa, comuneros y monto mayor a cero son obligatorios');
    }

    // Secretario solo Inasistencia a reuniones
    if (cargoUsuario === 'secretario') {
      const tipoMulta = await prisma.t_tipos_multa.findFirst({
        where: { nombre_tipo_multa: { contains: 'Inasistencia a reuniones', mode: 'insensitive' } },
      });
      if (!tipoMulta || parseInt(id_tipo_multa) !== tipoMulta.id_tipo_multa) {
        throw new Error('El secretario solo puede registrar multas por inasistencia a reuniones');
      }
    }

    // Validar que la fecha pertenece al año del periodo activo (masivo)
    await validarFechaPeriodoActivo(fecha_multa, 'La fecha de la multa');

    const data = [];
    for (const idComunero of ids_comuneros) {
      data.push({
        id_tipo_multa: parseInt(id_tipo_multa),
        id_comunero: parseInt(idComunero),
        monto: parseFloat(monto),
        motivo: motivo?.trim() || null,
        fecha_multa: fecha_multa ? new Date(fecha_multa) : undefined,
        creado_por: usuarioId,
      });
    }

    const result = await prisma.t_multas.createMany({ data });
    return { mensaje: `${result.count} multas creadas exitosamente`, cantidad: result.count };
  },

  async actualizarMulta(id, datos) {
    const multa = await prisma.t_multas.findUnique({ where: { id_multa: parseInt(id) } });
    if (!multa) throw new Error('Multa no encontrada');
    if (multa.estado !== 'pendiente') throw new Error('Solo se pueden editar multas pendientes');

    const update = {};
    if (datos.monto) update.monto = parseFloat(datos.monto);
    if (datos.motivo !== undefined) update.motivo = datos.motivo?.trim() || null;
    if (datos.fecha_multa) update.fecha_multa = new Date(datos.fecha_multa);
    if (datos.id_tipo_multa) update.id_tipo_multa = parseInt(datos.id_tipo_multa);

    return prisma.t_multas.update({
      where: { id_multa: parseInt(id) },
      data: update,
      include: { t_tipos_multa: true, t_comuneros: { include: { sector: true } } },
    });
  },

  async eliminarMulta(id) {
    const multa = await prisma.t_multas.findUnique({ where: { id_multa: parseInt(id) } });
    if (!multa) throw new Error('Multa no encontrada');
    if (multa.estado !== 'pendiente') throw new Error('Solo se pueden eliminar multas pendientes');

    await prisma.t_multas.delete({ where: { id_multa: parseInt(id) } });
    return { mensaje: 'Multa eliminada exitosamente' };
  },

  async pagarMulta(idMulta, usuarioId, cargoUsuario, metodo_pago = 'efectivo') {
    const multa = await prisma.t_multas.findUnique({
      where: { id_multa: parseInt(idMulta) },
      include: { t_tipos_multa: true },
    });
    if (!multa) throw new Error('Multa no encontrada');
    if (multa.estado === 'pagado') throw new Error('Esta multa ya está pagada');

    // Secretario solo puede cobrar multas de tipo Inasistencia a reuniones
    if (cargoUsuario === 'secretario' && multa.t_tipos_multa?.nombre_tipo_multa?.toLowerCase() !== 'inasistencia a reuniones') {
      throw new Error('El secretario solo puede cobrar multas por inasistencia a reuniones');
    }

    const metodosValidos = ['efectivo', 'transferencia', 'deposito'];
    const metodoPagoFinal = metodosValidos.includes(metodo_pago) ? metodo_pago : 'efectivo';

    const multaPagada = await prisma.t_multas.update({
      where: { id_multa: parseInt(idMulta) },
      data: { estado: 'pagado', metodo_pago: metodoPagoFinal, fecha_pago: new Date(), registrado_por: usuarioId },
      include: {
        t_tipos_multa: true,
        t_comuneros: { include: { sector: true } },
      },
    });

    notificaciones.notificarAComunero(
      multaPagada.id_comunero,
      'Pago de multa registrado',
      `Tu multa de $${Number(multaPagada.monto).toFixed(2)} por ${multaPagada.t_tipos_multa?.nombre_tipo_multa || 'multa'} ha sido pagada.`,
      '/mis-cuentas'
    ).catch(() => {});

    return multaPagada;
  },

  async pagarMultasMasivo(idsMultas, usuarioId, cargoUsuario) {
    // Secretario: verificar que todas sean de tipo Inasistencia
    if (cargoUsuario === 'secretario') {
      const multas = await prisma.t_multas.findMany({
        where: { id_multa: { in: idsMultas.map(Number) } },
        include: { t_tipos_multa: true },
      });
      const noPermitidas = multas.filter((m) => m.t_tipos_multa?.nombre_tipo_multa?.toLowerCase() !== 'inasistencia a reuniones');
      if (noPermitidas.length > 0) {
        throw new Error('El secretario solo puede cobrar multas por inasistencia a reuniones');
      }
    }

    const multasPagadas = await prisma.t_multas.findMany({
      where: { id_multa: { in: idsMultas.map(Number) }, estado: 'pendiente' },
      include: { t_tipos_multa: true },
    });
    const result = await prisma.t_multas.updateMany({
      where: { id_multa: { in: idsMultas.map(Number) }, estado: 'pendiente' },
      data: { estado: 'pagado', fecha_pago: new Date(), registrado_por: usuarioId },
    });

    const notificados = new Set();
    for (const m of multasPagadas) {
      if (!notificados.has(m.id_comunero)) {
        notificados.add(m.id_comunero);
        notificaciones.notificarAComunero(
          m.id_comunero,
          'Pago de multa registrado',
          `Tu multa de $${Number(m.monto).toFixed(2)} por ${m.t_tipos_multa?.nombre_tipo_multa || 'multa'} ha sido pagada.`,
          '/mis-cuentas'
        ).catch(() => {});
      }
    }

    return { mensaje: `${result.count} multas pagadas exitosamente`, cantidad: result.count };
  },

};

export default servicioMultas;