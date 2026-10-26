import api from './api';

export const obtenerDirectiva = () => api.get('/directiva').then(r => r.data);
export const listarCandidatosReemplazo = (idSector, incluirDirectivos = false) => {
  const params = {};
  if (idSector) params.id_sector = idSector;
  // incluirDirectivos=true en cierre de periodo: directivos actuales pueden ser reelegidos
  if (incluirDirectivos) params.incluir_directivos = 'true';
  return api.get('/directiva/candidatos-reemplazo', { params }).then(r => r.data);
};
export const reemplazarMiembro = (datos) => api.post('/directiva/reemplazar', datos).then(r => r.data);
export const asignarRoles = (cargos) => api.post('/directiva/asignar', { cargos }).then(r => r.data);
export const cerrarPeriodoAdministrativo = (cargos, fecha_inicio, fecha_fin) => api.post('/directiva/cerrar-periodo-administrativo', { cargos, fecha_inicio, fecha_fin }).then(r => r.data);
export const listarHistorialPeriodos = () => api.get('/directiva/historial').then(r => r.data);
