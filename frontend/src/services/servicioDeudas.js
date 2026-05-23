import api from './api';

export const listarTiposDeuda = () => api.get('/deudas/tipos').then(r => r.data);
export const listarDeudas = (filtros = {}) => api.get('/deudas', { params: filtros }).then(r => r.data);
export const obtenerDeuda = (id) => api.get(`/deudas/${id}`).then(r => r.data);
export const crearDeuda = (datos) => api.post('/deudas', datos).then(r => r.data);
export const crearDeudaMasiva = (datos) => api.post('/deudas/masivo', datos).then(r => r.data);
export const actualizarDeuda = (id, datos) => api.put(`/deudas/${id}`, datos).then(r => r.data);
export const eliminarDeuda = (id) => api.delete(`/deudas/${id}`).then(r => r.data);
export const pagarDeuda = (id) => api.patch(`/deudas/${id}/pagar`).then(r => r.data);
export const pagarDeudasMasivo = (ids) => api.post('/deudas/pagar-masivo', { ids }).then(r => r.data);

export const listarPendientesConsolidarDeudas = () => api.get('/deudas/consolidar/pendientes').then(r => r.data);
export const consolidarPagosDeudas = (idTipoDeuda, observaciones) => api.post(`/deudas/consolidar/${idTipoDeuda}`, { observaciones }).then(r => r.data);
export const listarHistorialConsolidacionesDeudas = () => api.get('/deudas/consolidar/historial').then(r => r.data);
