// =============================================================================
// Instancia de Axios con interceptores
// =============================================================================
// Configura la URL base, token JWT automático, y manejo de errores

import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// =============================================================================
// Interceptor de Request - Agrega token JWT
// =============================================================================
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// =============================================================================
// Interceptor de Response - Manejo de errores
// =============================================================================
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Si el token expiró, limpiar sesión y redirigir al login
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');

      // Solo redirigir si no estamos ya en login o registro
      const rutasPublicas = ['/login', '/registro', '/restablecer-contrasena'];
      const rutaActual = window.location.pathname;
      if (!rutasPublicas.some((ruta) => rutaActual.startsWith(ruta))) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default api;
