// =============================================================================
// SIGIREC PWA - Base de Datos Local (IndexedDB vía Dexie.js)
// =============================================================================
// Versión 4: Renombra deudas→multas y tipos_deuda→tipos_multa
// =============================================================================

import Dexie from 'dexie';

const db = new Dexie('SigirecDB');

// Versión 2 (existente) — mantener para compatibilidad de migración
db.version(2).stores({
  comuneros: 'id_comunero, cedula, nombres, apellidos, id_sector, estado',
  sectores: 'id_sector, nombre_sector',
  motivos_aporte: 'id_motivo_aporte, titulo, estado',
  tipos_aporte: 'id_tipo_aporte, nombre_tipo_aporte',
  tipos_multa: 'id_tipo_multa, nombre_tipo_multa',
  tipos_movimiento: 'id_tipo_movimiento, nombre_tipo_movimiento, naturaleza',
  multas: 'id_multa, id_comunero, estado',
  pendientes_sync: '++id, accion, modulo, url, fecha_creacion, intentos, estado',
});

// Versión 3 — Soporte offline mejorado
db.version(3).stores({
  comuneros: 'id_comunero, cedula, nombres, apellidos, id_sector, estado',
  sectores: 'id_sector, nombre_sector',
  motivos_aporte: 'id_motivo_aporte, titulo, estado',
  tipos_aporte: 'id_tipo_aporte, nombre_tipo_aporte',
  tipos_multa: 'id_tipo_multa, nombre_tipo_multa',
  tipos_movimiento: 'id_tipo_movimiento, nombre_tipo_movimiento, naturaleza',
  multas: 'id_multa, id_comunero, estado',
  pendientes_sync: '++id, idempotency_key, accion, modulo, url, fecha_creacion, intentos, estado',
  cache_api: '++id, &url, timestamp, id_usuario',
}).upgrade((tx) => {
  return tx.table('pendientes_sync').toCollection().modify((registro) => {
    if (!registro.idempotency_key) {
      registro.idempotency_key = crypto.randomUUID();
    }
  });
});

export default db;
