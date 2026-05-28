import api from './api';

export const obtenerDashboard = (params) => api.get('/dashboard', { params }).then(r => r.data);
export const obtenerMovimientosRecientes = (params) => api.get('/dashboard/movimientos-recientes', { params }).then(r => r.data);
export const obtenerTendenciaMensual = (params) => api.get('/dashboard/tendencia-mensual', { params }).then(r => r.data);
export const obtenerDistribucionGastos = (params) => api.get('/dashboard/distribucion-gastos', { params }).then(r => r.data);
export const obtenerDistribucionIngresos = (params) => api.get('/dashboard/distribucion-ingresos', { params }).then(r => r.data);
export const obtenerSectores = () => api.get('/dashboard/sectores').then(r => r.data);
