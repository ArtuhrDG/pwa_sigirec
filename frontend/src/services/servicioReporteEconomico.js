import api from './api';

export const obtenerDatosReporteEconomico = (params = {}) =>
  api.get('/reporte-economico', { params }).then(r => r.data);
