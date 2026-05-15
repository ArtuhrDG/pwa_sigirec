import prisma from '../utils/prisma.js';

const servicioNotificaciones = {
  async listar(idUsuario) {
    return prisma.notificacion.findMany({
      where: { id_usuario: parseInt(idUsuario) },
      orderBy: { fecha_envio: 'desc' },
      take: 50,
    });
  },

  async contarNoLeidas(idUsuario) {
    return prisma.notificacion.count({
      where: { id_usuario: parseInt(idUsuario), leida: false },
    });
  },

  async marcarLeida(id) {
    return prisma.notificacion.update({
      where: { id_notificacion: parseInt(id) },
      data: { leida: true },
    });
  },

  async marcarTodasLeidas(idUsuario) {
    await prisma.notificacion.updateMany({
      where: { id_usuario: parseInt(idUsuario), leida: false },
      data: { leida: true },
    });
    return { mensaje: 'Todas las notificaciones marcadas como leídas' };
  },

  async crear(datos) {
    const { id_usuario, titulo, mensaje } = datos;
    return prisma.notificacion.create({
      data: {
        id_usuario: parseInt(id_usuario),
        titulo,
        mensaje,
      },
    });
  },

  async suscribirPush(idUsuario, subscription) {
    const existente = await prisma.suscripcionPush.findFirst({
      where: { id_usuario: parseInt(idUsuario), endpoint: subscription.endpoint },
    });

    if (existente) {
      return prisma.suscripcionPush.update({
        where: { id_suscripcion_push: existente.id_suscripcion_push },
        data: { claves: subscription.keys, activa: true },
      });
    }

    return prisma.suscripcionPush.create({
      data: {
        id_usuario: parseInt(idUsuario),
        endpoint: subscription.endpoint,
        claves: subscription.keys,
      },
    });
  },

  async desuscribirPush(idUsuario, endpoint) {
    await prisma.suscripcionPush.updateMany({
      where: { id_usuario: parseInt(idUsuario), endpoint },
      data: { activa: false },
    });
    return { mensaje: 'Desuscrito exitosamente' };
  },
};

export default servicioNotificaciones;
