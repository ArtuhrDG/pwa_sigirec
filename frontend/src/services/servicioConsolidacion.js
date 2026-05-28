import api from './api';

export const listarPendientesConsolidacion = () => api.get('/consolidacion/pendientes').then(r => r.data);
export const consolidarMultas = (idTipoMulta, anio) => api.post(`/consolidacion/multas/${idTipoMulta}/${anio}`).then(r => r.data);
export const consolidarAportes = (idMotivoAporte, anio) => api.post(`/consolidacion/aportes/${idMotivoAporte}/${anio}`).then(r => r.data);
export const listarHistorialConsolidacion = () => api.get('/consolidacion/historial').then(r => r.data);
