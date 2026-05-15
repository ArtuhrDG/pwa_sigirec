import api from './api';

export const obtenerPerfil = async () => {
  const res = await api.get('/perfil');
  return res.data;
};

export const actualizarPerfil = async (datos) => {
  const res = await api.put('/perfil', datos);
  return res.data;
};
