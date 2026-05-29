import api from './api';

const BASE = '/admin-catalogos';

export const listarCatalogos = (tabla) => api.get(`${BASE}/${tabla}`).then(r => r.data);
export const crearCatalogos = (tabla, datos) => api.post(`${BASE}/${tabla}`, datos).then(r => r.data);
export const actualizarCatalogos = (tabla, id, datos) => api.put(`${BASE}/${tabla}/${id}`, datos).then(r => r.data);
export const eliminarCatalogos = (tabla, id) => api.delete(`${BASE}/${tabla}/${id}`).then(r => r.data);
