import api from './api';

export const obtenerPeriodoActivo = async () => {
  const res = await api.get('/periodo-activo');
  return res.data;
};

export const listarPeriodos = async () => {
  const res = await api.get('/periodos');
  return res.data;
};