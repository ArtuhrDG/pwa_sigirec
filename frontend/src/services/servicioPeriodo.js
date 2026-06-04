import api from './api';

/**
 * Obtiene el periodo de gestión activo del backend.
 * Retorna { id_periodo_gestion, anio, fecha_inicio, fecha_fin, estado }
 */
export const obtenerPeriodoActivo = async () => {
  const res = await api.get('/periodo-activo');
  return res.data;
};
