import servicioNotificaciones from '../services/servicioNotificaciones.js';
import env from '../config/env.js';

const controladorNotificaciones = {
  async obtenerVapidKey(req, res) {
    res.json({ ok: true, publicKey: env.VAPID_PUBLIC_KEY });
  },

  async listar(req, res) {
    try {
      const notis = await servicioNotificaciones.listar(req.usuario?.id_usuario);
      res.json({ ok: true, datos: notis });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener notificaciones' });
    }
  },

  async contarNoLeidas(req, res) {
    try {
      const count = await servicioNotificaciones.contarNoLeidas(req.usuario?.id_usuario);
      res.json({ ok: true, datos: { no_leidas: count } });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al contar notificaciones' });
    }
  },

  async marcarLeida(req, res) {
    try {
      await servicioNotificaciones.marcarLeida(req.params.id);
      res.json({ ok: true, mensaje: 'Notificación marcada como leída' });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al marcar notificación' });
    }
  },

  async marcarTodasLeidas(req, res) {
    try {
      const resultado = await servicioNotificaciones.marcarTodasLeidas(req.usuario?.id_usuario);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al marcar notificaciones' });
    }
  },

  async suscribirPush(req, res) {
    try {
      const resultado = await servicioNotificaciones.suscribirPush(req.usuario?.id_usuario, req.body);
      res.status(201).json({ ok: true, mensaje: 'Suscrito a notificaciones push', datos: resultado });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al suscribir' });
    }
  },

  async desuscribirPush(req, res) {
    try {
      const resultado = await servicioNotificaciones.desuscribirPush(req.usuario?.id_usuario, req.body.endpoint);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al desuscribir' });
    }
  },
};

export default controladorNotificaciones;
