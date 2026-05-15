import Dexie from 'dexie';

const db = new Dexie('SigirecDB');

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

export default db;
