import api from './api';

export const obtenerDashboard = () => api.get('/dashboard').then(r => r.data);
export const obtenerMovimientosRecientes = () => api.get('/dashboard/movimientos-recientes').then(r => r.data);
