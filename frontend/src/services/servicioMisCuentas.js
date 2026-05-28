import api from './api';

export const obtenerResumenMisCuentas = () => api.get('/mis-cuentas/resumen').then(r => r.data);
export const listarAportesPersonales = (estado) => api.get('/mis-cuentas/aportes', { params: { estado } }).then(r => r.data);
export const listarMultasPersonales = (estado) => api.get('/mis-cuentas/multas', { params: { estado } }).then(r => r.data);
