import api from './api';

export const listarTiposMovimiento = (naturaleza) => api.get('/movimientos/tipos', { params: { naturaleza } }).then(r => r.data);
export const listarMovimientos = (filtros = {}) => api.get('/movimientos', { params: filtros }).then(r => r.data);
export const obtenerResumen = () => api.get('/movimientos/resumen').then(r => r.data);
export const obtenerMovimiento = (id) => api.get(`/movimientos/${id}`).then(r => r.data);
export const crearMovimiento = (datos) => api.post('/movimientos', datos).then(r => r.data);
export const actualizarMovimiento = (id, datos) => api.put(`/movimientos/${id}`, datos).then(r => r.data);
export const eliminarMovimiento = (id) => api.delete(`/movimientos/${id}`).then(r => r.data);
