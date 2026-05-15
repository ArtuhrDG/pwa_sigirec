import db from '../config/db';
import api from './api';

const MAX_INTENTOS = 3;

const syncQueueService = {
  async encolar({ accion, modulo, url, datos }) {
    const token = localStorage.getItem('token');
    await db.pendientes_sync.add({
      accion,
      modulo,
      url,
      datos,
      token,
      fecha_creacion: new Date().toISOString(),
      intentos: 0,
      estado: 'pendiente',
    });
  },

  async listarPendientes() {
    return db.pendientes_sync
      .where('estado')
      .anyOf('pendiente', 'fallido')
      .sortBy('fecha_creacion');
  },

  async sincronizarTodo() {
    const pendientes = await this.listarPendientes();
    if (pendientes.length === 0) return { sincronizados: 0, fallidos: 0 };

    let sincronizados = 0;
    let fallidos = 0;

    for (const op of pendientes) {
      try {
        if (op.token) {
          api.defaults.headers.common['Authorization'] = `Bearer ${op.token}`;
        }

        let respuesta;
        switch (op.accion) {
          case 'POST':
            respuesta = await api.post(op.url, op.datos);
            break;
          case 'PUT':
            respuesta = await api.put(op.url, op.datos);
            break;
          case 'PATCH':
            respuesta = await api.patch(op.url, op.datos);
            break;
          case 'DELETE':
            respuesta = await api.delete(op.url);
            break;
        }

        if (respuesta?.data?.ok) {
          await db.pendientes_sync.delete(op.id);
          sincronizados++;
        } else {
          throw new Error(respuesta?.data?.mensaje || 'Error del servidor');
        }
      } catch (error) {
        const nuevosIntentos = (op.intentos || 0) + 1;
        if (nuevosIntentos >= MAX_INTENTOS) {
          await db.pendientes_sync.update(op.id, {
            estado: 'fallido',
            intentos: nuevosIntentos,
            ultimo_error: error.response?.data?.mensaje || error.message,
          });
          fallidos++;
        } else {
          await db.pendientes_sync.update(op.id, {
            estado: 'pendiente',
            intentos: nuevosIntentos,
            ultimo_error: error.response?.data?.mensaje || error.message,
          });
          fallidos++;
        }
      }
    }

    return { sincronizados, fallidos, total: pendientes.length };
  },

  async contarPendientes() {
    return db.pendientes_sync
      .where('estado')
      .anyOf('pendiente', 'fallido')
      .count();
  },

  async limpiarFallidos() {
    await db.pendientes_sync.where('estado').equals('fallido').delete();
  },
};

export default syncQueueService;
