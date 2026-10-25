// =============================================================================
// SIGIREC PWA - Base de Datos Local (IndexedDB vía Dexie.js)
// =============================================================================
// Versión 4: Renombra deudas→multas y tipos_deuda→tipos_multa
// =============================================================================

import Dexie from 'dexie';

const db = new Dexie('SigirecDB');

// Versión 2 — Schema con nombres antiguos (deudas, tipos_deuda)
db.version(2).stores({
  comuneros: 'id_comunero, cedula, nombres, apellidos, id_sector, estado',
  sectores: 'id_sector, nombre_sector',
  motivos_aporte: 'id_motivo_aporte, titulo, estado',
  tipos_aporte: 'id_tipo_aporte, nombre_tipo_aporte',
  tipos_deuda: 'id_tipo_deuda, nombre_tipo_deuda',
  tipos_movimiento: 'id_tipo_movimiento, nombre_tipo_movimiento, naturaleza',
  deudas: 'id_deuda, id_comunero, estado',
  pendientes_sync: '++id, accion, modulo, url, fecha_creacion, intentos, estado',
});

// Versión 3 — Soporte offline mejorado (nombres aún antiguos)
db.version(3).stores({
  comuneros: 'id_comunero, cedula, nombres, apellidos, id_sector, estado',
  sectores: 'id_sector, nombre_sector',
  motivos_aporte: 'id_motivo_aporte, titulo, estado',
  tipos_aporte: 'id_tipo_aporte, nombre_tipo_aporte',
  tipos_deuda: 'id_tipo_deuda, nombre_tipo_deuda',
  tipos_movimiento: 'id_tipo_movimiento, nombre_tipo_movimiento, naturaleza',
  deudas: 'id_deuda, id_comunero, estado',
  pendientes_sync: '++id, idempotency_key, accion, modulo, url, fecha_creacion, intentos, estado',
  cache_api: '++id, &url, timestamp, id_usuario',
}).upgrade((tx) => {
  return tx.table('pendientes_sync').toCollection().modify((registro) => {
    if (!registro.idempotency_key) {
      registro.idempotency_key = crypto.randomUUID();
    }
  });
});

// Versión 4 — Renombra deudas→multas y tipos_deuda→tipos_multa
db.version(4).stores({
  comuneros: 'id_comunero, cedula, nombres, apellidos, id_sector, estado',
  sectores: 'id_sector, nombre_sector',
  motivos_aporte: 'id_motivo_aporte, titulo, estado',
  tipos_aporte: 'id_tipo_aporte, nombre_tipo_aporte',
  tipos_multa: 'id_tipo_multa, nombre_tipo_multa',
  tipos_movimiento: 'id_tipo_movimiento, nombre_tipo_movimiento, naturaleza',
  multas: 'id_multa, id_comunero, estado',
  pendientes_sync: '++id, idempotency_key, accion, modulo, url, fecha_creacion, intentos, estado',
  cache_api: '++id, &url, timestamp, id_usuario',
}).upgrade(async (tx) => {
  const oldDeudas = tx.table('deudas');
  const oldTiposDeuda = tx.table('tipos_deuda');
  const oldPendientes = tx.table('pendientes_sync');

  if (oldDeudas && oldTiposDeuda) {
    const deudasCount = await oldDeudas.count();
    const tiposCount = await oldTiposDeuda.count();
    if (deudasCount > 0) {
      const items = await oldDeudas.toArray();
      await tx.table('multas').bulkAdd(items.map((item) => ({
        id_multa: item.id_deuda,
        id_tipo_multa: item.id_tipo_deuda,
        id_comunero: item.id_comunero,
        monto: item.monto || 0,
        estado: item.estado || 'pendiente',
        motivo: item.motivo || '',
        fecha_multa: item.fecha_multa || item.fecha_creacion,
      })));
    }
    if (tiposCount > 0) {
      const items = await oldTiposDeuda.toArray();
      await tx.table('tipos_multa').bulkAdd(items.map((item) => ({
        id_tipo_multa: item.id_tipo_deuda,
        nombre_tipo_multa: item.nombre_tipo_deuda,
      })));
    }
  }

  if (oldPendientes) {
    await oldPendientes.toCollection().modify((reg) => {
      if (reg.modulo === 'deudas') reg.modulo = 'multas';
      if (reg.url) reg.url = reg.url.replace('/deudas', '/multas');
    });
  }
});

export default db;
