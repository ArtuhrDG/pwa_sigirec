import api from './api';

export const listarTiposMulta = () => api.get('/multas/tipos').then(r => r.data);
export const listarMultas = (filtros = {}) => api.get('/multas', { params: filtros }).then(r => r.data);
export const obtenerMulta = (id) => api.get(`/multas/${id}`).then(r => r.data);
export const crearMulta = (datos) => api.post('/multas', datos).then(r => r.data);
export const crearMultaMasiva = (datos) => api.post('/multas/masivo', datos).then(r => r.data);
export const actualizarMulta = (id, datos) => api.put(`/multas/${id}`, datos).then(r => r.data);
export const eliminarMulta = (id) => api.delete(`/multas/${id}`).then(r => r.data);
export const pagarMulta = (id) => api.patch(`/multas/${id}/pagar`).then(r => r.data);
export const pagarMultasMasivo = (ids) => api.post('/multas/pagar-masivo', { ids }).then(r => r.data);

export const listarPendientesConsolidarMultas = () => api.get('/multas/consolidar/pendientes').then(r => r.data);
export const consolidarPagosMultas = (idTipoMulta, observaciones) => api.post(`/multas/consolidar/${idTipoMulta}`, { observaciones }).then(r => r.data);
export const listarHistorialConsolidacionesMultas = () => api.get('/multas/consolidar/historial').then(r => r.data);