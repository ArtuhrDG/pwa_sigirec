import prisma from '../utils/prisma.js';
import webpush from 'web-push';
import env from '../config/env.js';

const vapidEmail = env.VAPID_EMAIL?.startsWith('mailto:') ? env.VAPID_EMAIL : `mailto:${env.VAPID_EMAIL}`;
webpush.setVapidDetails(vapidEmail, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);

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

  async enviarPush(idUsuario, { titulo, mensaje, url = '/' }) {
    const subs = await prisma.suscripcionPush.findMany({
      where: { id_usuario: parseInt(idUsuario), activa: true },
    });

    const payload = JSON.stringify({ titulo, mensaje, url, icon: '/icon-192x192.png', badge: '/icon-96x96.png' });

    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.claves },
          payload
        );
      } catch (err) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          await prisma.suscripcionPush.update({
            where: { id_suscripcion_push: sub.id_suscripcion_push },
            data: { activa: false },
          });
        }
      }
    }
  },

  async crearYNotificar({ id_usuario, titulo, mensaje, url }) {
    await this.crear({ id_usuario, titulo, mensaje });
    await this.enviarPush(id_usuario, { titulo, mensaje, url });
  },

  async notificarAComunero(idComunero, titulo, mensaje, url) {
    const usuario = await prisma.usuario.findFirst({
      where: { id_comunero: parseInt(idComunero) },
    });
    if (usuario) {
      await this.crearYNotificar({ id_usuario: usuario.id_usuario, titulo, mensaje, url });
    }
  },
};

export default servicioNotificaciones;
