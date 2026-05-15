import api from './api';

export const listarComuneros = async (filtros = {}) => {
  const params = {};
  if (filtros.estado) params.estado = filtros.estado;
  if (filtros.id_sector) params.id_sector = filtros.id_sector;
  if (filtros.busqueda) params.busqueda = filtros.busqueda;
  const res = await api.get('/comuneros', { params });
  return res.data;
};

export const obtenerComunero = async (id) => {
  const res = await api.get(`/comuneros/${id}`);
  return res.data;
};

export const crearComunero = async (datos) => {
  const res = await api.post('/comuneros', datos);
  return res.data;
};

export const actualizarComunero = async (id, datos) => {
  const res = await api.put(`/comuneros/${id}`, datos);
  return res.data;
};

export const cambiarEstadoComunero = async (id, estado) => {
  const res = await api.patch(`/comuneros/${id}/estado`, { estado });
  return res.data;
};

export const eliminarComunero = async (id) => {
  const res = await api.delete(`/comuneros/${id}`);
  return res.data;
};

export const listarSectores = async () => {
  const res = await api.get('/comuneros/sectores');
  return res.data;
};

export const listarRoles = async () => {
  const res = await api.get('/comuneros/roles');
  return res.data;
};
