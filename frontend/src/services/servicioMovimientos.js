import api from './api';

export const listarTiposMovimiento = (naturaleza) => {
  const params = {};
  if (naturaleza) params.naturaleza = naturaleza;
  return api.get('/movimientos/tipos', { params }).then(r => r.data);
};
export const listarMovimientos = (filtros = {}) => api.get('/movimientos', { params: filtros }).then(r => r.data);
export const obtenerResumen = (filtros = {}) => api.get('/movimientos/resumen', { params: filtros }).then(r => r.data);
export const obtenerMovimiento = (id) => api.get(`/movimientos/${id}`).then(r => r.data);
export const crearMovimiento = (datos) => api.post('/movimientos', datos).then(r => r.data);
export const actualizarMovimiento = (id, datos) => api.put(`/movimientos/${id}`, datos).then(r => r.data);
export const eliminarMovimiento = (id) => api.delete(`/movimientos/${id}`).then(r => r.data);
