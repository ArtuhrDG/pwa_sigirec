// =============================================================================
// SIGIREC PWA - Servicio de Cola de Sincronización Offline
// =============================================================================
// Gestiona operaciones pendientes cuando no hay conexión a internet.
// Sincronización batch con idempotencia y backoff exponencial.
// =============================================================================

import db from '../config/db';
import api from './api';

const MAX_INTENTOS = 5;

const syncQueueService = {
  /**
   * Encola una operación para sincronización posterior
   * Genera automáticamente un UUID de idempotencia para evitar duplicados
   */
  async encolar({ accion, modulo, url, datos }) {
    const token = localStorage.getItem('token');
    const idempotencyKey = crypto.randomUUID();

    await db.pendientes_sync.add({
      idempotency_key: idempotencyKey,
      accion,
      modulo,
      url,
      datos: datos || null,
      token,
      fecha_creacion: new Date().toISOString(),
      intentos: 0,
      estado: 'pendiente',
      ultimo_error: null,
    });

    return idempotencyKey;
  },

  /**
   * Lista todas las operaciones pendientes o fallidas
   */
  async listarPendientes() {
    return db.pendientes_sync
      .where('estado')
      .anyOf('pendiente', 'fallido')
      .sortBy('fecha_creacion');
  },

  /**
   * Sincronización batch — agrupa operaciones por módulo y las envía
   * al endpoint /api/sync/batch en una sola petición
   */
  async sincronizarTodo() {
    const pendientes = await this.listarPendientes();
    if (pendientes.length === 0) return { sincronizados: 0, fallidos: 0, conflictos: 0, total: 0 };

    // Agrupar operaciones por tipo para el batch
    const batch = {
      idempotency_keys: [],
      aportes_pagar: [],
      aportes_exceptuar: [],
      multas_crear: [],
      multas_pagar: [],
      movimientos_crear: [],
    };

    // Mapeo de idempotency_key a registro local para procesar respuestas
    const mapaOperaciones = new Map();

    for (const op of pendientes) {
      mapaOperaciones.set(op.idempotency_key, op);
      batch.idempotency_keys.push(op.idempotency_key);

      // Clasificar la operación según su módulo y acción
      if (op.modulo === 'aportes' && op.accion === 'POST' && op.url.includes('/pagar')) {
        batch.aportes_pagar.push({
          idempotency_key: op.idempotency_key,
          ...op.datos,
        });
      } else if (op.modulo === 'aportes' && op.accion === 'POST' && op.url.includes('/exceptuar')) {
        batch.aportes_exceptuar.push({
          idempotency_key: op.idempotency_key,
          id_registro: op.url.split('/').pop(),
          ...op.datos,
        });
      } else if (op.modulo === 'multas' && op.accion === 'POST' && (op.url === '/multas' || op.url === '/multas/masivo')) {
        batch.multas_crear.push({
          idempotency_key: op.idempotency_key,
          ...op.datos,
        });
      } else if (op.modulo === 'multas' && op.accion === 'PATCH' && op.url.includes('/pagar')) {
        const idMulta = parseInt(op.url.split('/').filter(s => /^\d+$/.test(s)).pop());
        if (idMulta) {
          batch.multas_pagar.push({
            idempotency_key: op.idempotency_key,
            id_multa: idMulta,
          });
        }
      } else if (op.modulo === 'movimientos' && op.accion === 'POST') {
        batch.movimientos_crear.push({
          idempotency_key: op.idempotency_key,
          ...op.datos,
        });
      } else {
        // Operaciones no reconocidas: sincronizar individualmente como fallback
        await this._sincronizarIndividual(op);
        continue;
      }
    }

    // Si no hay operaciones batch, retornar resultados de las individuales
    const tieneOperacionesBatch =
      batch.aportes_pagar.length > 0 ||
      batch.aportes_exceptuar.length > 0 ||
      batch.multas_crear.length > 0 ||
      batch.multas_pagar.length > 0 ||
      batch.movimientos_crear.length > 0;

    if (!tieneOperacionesBatch) {
      const pendientesActuales = await this.contarPendientes();
      return { sincronizados: 0, fallidos: 0, conflictos: 0, total: pendientesActuales };
    }

    // Enviar batch al servidor
    try {
      const respuesta = await api.post('/sync/batch', batch);
      const { resultados } = respuesta.data;

      let sincronizados = 0;
      let fallidos = 0;
      let conflictos = 0;

      // Procesar operaciones exitosas — eliminar de la cola local
      for (const exito of resultados.exitosos || []) {
        const op = mapaOperaciones.get(exito.idempotency_key);
        if (op) {
          await db.pendientes_sync.delete(op.id);
          sincronizados++;
        }
      }

      // Procesar conflictos — eliminar de la cola local (el dato ya existe en el servidor)
      for (const conflicto of resultados.conflictos || []) {
        const op = mapaOperaciones.get(conflicto.idempotency_key);
        if (op) {
          await db.pendientes_sync.delete(op.id);
          conflictos++;
        }
      }

      // Procesar fallos — incrementar intentos o marcar como fallido
      for (const fallo of resultados.fallidos || []) {
        const op = mapaOperaciones.get(fallo.idempotency_key);
        if (op) {
          const nuevosIntentos = (op.intentos || 0) + 1;
          await db.pendientes_sync.update(op.id, {
            intentos: nuevosIntentos,
            estado: nuevosIntentos >= MAX_INTENTOS ? 'fallido' : 'pendiente',
            ultimo_error: fallo.error || 'Error desconocido del servidor',
          });
          fallidos++;
        }
      }

      return { sincronizados, fallidos, conflictos, total: pendientes.length };
    } catch (error) {
      // Error de red general — incrementar intentos en todas las operaciones
      console.error('[SyncQueue] Error en sincronización batch:', error);

      for (const op of pendientes) {
        const nuevosIntentos = (op.intentos || 0) + 1;
        await db.pendientes_sync.update(op.id, {
          intentos: nuevosIntentos,
          estado: nuevosIntentos >= MAX_INTENTOS ? 'fallido' : 'pendiente',
          ultimo_error: error.response?.data?.mensaje || error.message || 'Error de red',
        });
      }

      return { sincronizados: 0, fallidos: pendientes.length, conflictos: 0, total: pendientes.length };
    }
  },

  /**
   * Sincronización individual (fallback para operaciones no reconocidas)
   */
  async _sincronizarIndividual(op) {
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
      } else {
        throw new Error(respuesta?.data?.mensaje || 'Error del servidor');
      }
    } catch (error) {
      const nuevosIntentos = (op.intentos || 0) + 1;
      const esConflicto = error.response?.status === 409;

      if (esConflicto) {
        // Conflicto: el registro ya existe, eliminar de la cola
        await db.pendientes_sync.delete(op.id);
      } else {
        await db.pendientes_sync.update(op.id, {
          intentos: nuevosIntentos,
          estado: nuevosIntentos >= MAX_INTENTOS ? 'fallido' : 'pendiente',
          ultimo_error: error.response?.data?.mensaje || error.message,
        });
      }
    }
  },

  /**
   * Cuenta operaciones pendientes de sincronización
   */
  async contarPendientes() {
    return db.pendientes_sync
      .where('estado')
      .anyOf('pendiente', 'fallido')
      .count();
  },

  /**
   * Obtiene un resumen legible de las operaciones pendientes por módulo
   */
  async obtenerResumen() {
    const pendientes = await this.listarPendientes();
    const resumen = { aportes: 0, multas: 0, movimientos: 0, otros: 0, total: pendientes.length };

    for (const op of pendientes) {
      if (op.modulo === 'aportes') resumen.aportes++;
      else if (op.modulo === 'multas') resumen.multas++;
      else if (op.modulo === 'movimientos') resumen.movimientos++;
      else resumen.otros++;
    }

    return resumen;
  },

  /**
   * Lista operaciones pendientes con detalles legibles para el usuario
   */
  async listarPendientesDetallado() {
    const pendientes = await this.listarPendientes();
    return pendientes.map((op) => ({
      id: op.id,
      idempotency_key: op.idempotency_key,
      modulo: op.modulo,
      accion: op.accion,
      estado: op.estado,
      intentos: op.intentos,
      ultimo_error: op.ultimo_error,
      fecha_creacion: op.fecha_creacion,
      descripcion: this._generarDescripcion(op),
    }));
  },

  /**
   * Genera una descripción legible de una operación pendiente
   */
  _generarDescripcion(op) {
    const acciones = {
      aportes: { POST: 'Cobro de aporte', PUT: 'Edición de aporte', DELETE: 'Eliminación de aporte' },
      multas: { POST: 'Registro de multa', PATCH: 'Pago de multa', PUT: 'Edición de multa', DELETE: 'Eliminación de multa' },
      movimientos: { POST: 'Registro de movimiento', PUT: 'Edición de movimiento', DELETE: 'Anulación de movimiento' },
    };

    return acciones[op.modulo]?.[op.accion] || `${op.accion} en ${op.modulo || 'desconocido'}`;
  },

  /**
   * Elimina operaciones marcadas como fallidas
   */
  async limpiarFallidos() {
    await db.pendientes_sync.where('estado').equals('fallido').delete();
  },

  /**
   * Limpia TODA la cola de sincronización (usar con precaución)
   */
  async limpiarTodo() {
    await db.pendientes_sync.clear();
  },
};

export default syncQueueService;
