import api from './api';

export const listarPendientesConsolidacion = (estado = 'pendientes') => api.get('/consolidacion/pendientes', { params: { estado } }).then(r => r.data);
export const consolidarMultas = (idTipoMulta, anio) => api.post(`/consolidacion/multas/${idTipoMulta}/${anio}`).then(r => r.data);
export const consolidarAportes = (idMotivoAporte, anio) => api.post(`/consolidacion/aportes/${idMotivoAporte}/${anio}`).then(r => r.data);
