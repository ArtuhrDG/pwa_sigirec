import api from './api';

export const listarTiposAporte = () => api.get('/aportes/tipos').then(r => r.data);
export const listarMotivos = () => api.get('/aportes/motivos').then(r => r.data);
export const obtenerMotivo = (id) => api.get(`/aportes/motivos/${id}`).then(r => r.data);
export const crearMotivo = (datos) => api.post('/aportes/motivos', datos).then(r => r.data);
export const actualizarMotivo = (id, datos) => api.put(`/aportes/motivos/${id}`, datos).then(r => r.data);
export const eliminarMotivo = (id) => api.delete(`/aportes/motivos/${id}`).then(r => r.data);

export const listarPendientes = (idSector) => api.get('/aportes/pendientes', { params: { id_sector: idSector } }).then(r => r.data);
export const registrarPagoAporte = (datos) => api.post('/aportes/pagar', datos).then(r => r.data);
export const exceptuarRegistro = (idRegistro, detalle) => api.post(`/aportes/exceptuar/${idRegistro}`, { detalle }).then(r => r.data);

export const listarPendientesConsolidar = () => api.get('/aportes/consolidar/pendientes').then(r => r.data);
export const consolidarAportes = (idTipoAporte, observaciones) => api.post(`/aportes/consolidar/${idTipoAporte}`, { observaciones }).then(r => r.data);
export const listarHistorialConsolidaciones = () => api.get('/aportes/consolidar/historial').then(r => r.data);

export const editarRegistroAporte = (idRegistro, datos) => api.put(`/aportes/registros/${idRegistro}`, datos).then(r => r.data);
export const eliminarRegistroAporte = (idRegistro) => api.delete(`/aportes/registros/${idRegistro}`).then(r => r.data);
