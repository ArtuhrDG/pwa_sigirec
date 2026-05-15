import api from './api';

export const obtenerResumenMisCuentas = () => api.get('/mis-cuentas/resumen').then(r => r.data);
export const listarDeudasPersonales = (estado) => api.get('/mis-cuentas/deudas', { params: { estado } }).then(r => r.data);
