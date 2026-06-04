import api from './api';

export const listarParametros = () => api.get('/parametros').then(r => r.data);
export const actualizarParametro = (id, valor) => api.put(`/parametros/${id}`, { valor }).then(r => r.data);
