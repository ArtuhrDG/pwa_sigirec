import api from './api';

export const obtenerVapidKey = () => api.get('/notificaciones/push/vapid-key').then(r => r.data);
export const listarNotificaciones = () => api.get('/notificaciones').then(r => r.data);
export const contarNoLeidas = () => api.get('/notificaciones/no-leidas').then(r => r.data);
export const marcarLeida = (id) => api.patch(`/notificaciones/${id}/leer`).then(r => r.data);
export const marcarTodasLeidas = () => api.post('/notificaciones/leer-todas').then(r => r.data);
export const suscribirPush = (subscription) => api.post('/notificaciones/push/suscribir', subscription).then(r => r.data);
export const desuscribirPush = (endpoint) => api.post('/notificaciones/push/desuscribir', { endpoint }).then(r => r.data);
