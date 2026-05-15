import api from './api';

export const obtenerDirectiva = () => api.get('/directiva').then(r => r.data);
export const listarCandidatos = () => api.get('/directiva/candidatos').then(r => r.data);
export const reemplazarMiembro = (datos) => api.post('/directiva/reemplazar', datos).then(r => r.data);
export const cambioCompleto = (cargos, fecha_inicio, fecha_fin) => api.post('/directiva/cambio-completo', { cargos, fecha_inicio, fecha_fin }).then(r => r.data);
export const asignarRoles = (cargos) => api.post('/directiva/asignar', { cargos }).then(r => r.data);
export const cerrarPeriodo = () => api.post('/directiva/cerrar-periodo').then(r => r.data);
export const listarHistorialPeriodos = () => api.get('/directiva/historial').then(r => r.data);
