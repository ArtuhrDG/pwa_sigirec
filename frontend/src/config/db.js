// =============================================================================
// Base de Datos Local - Dexie (IndexedDB)
// =============================================================================
// Para funcionalidades offline: cache de datos y registros pendientes
// de sincronización

import Dexie from 'dexie';

const db = new Dexie('SigirecDB');

// Definir esquema de la base de datos local
db.version(1).stores({
  // Datos cacheados para consulta offline
  comuneros: 'id_comunero, cedula, nombres, apellidos, id_sector, estado',
  sectores: 'id_sector, nombre_sector',

  // Cola de sincronización: registros creados offline pendientes de enviar
  pendientes_sync: '++id, tipo, datos, fecha_creacion, intentos',
});

export default db;
