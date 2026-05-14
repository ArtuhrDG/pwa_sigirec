// =============================================================================
// Servicio de Autenticación - SIGIREC (Frontend)
// =============================================================================

import api from './api';

const servicioAuth = {
  /**
   * Iniciar sesión.
   * @param {string} nombreUsuario
   * @param {string} contrasena
   * @returns {Promise<{ok: boolean, datos: {token: string, usuario: object}}>}
   */
  async login(nombreUsuario, contrasena) {
    try {
      const respuesta = await api.post('/auth/login', {
        nombre_usuario: nombreUsuario,
        contrasena,
      });

      if (respuesta.data.ok) {
        localStorage.setItem('token', respuesta.data.datos.token);
        localStorage.setItem(
          'usuario',
          JSON.stringify(respuesta.data.datos.usuario)
        );
      }

      return respuesta.data;
    } catch (error) {
      // Error de red
      if (error.code === 'ERR_NETWORK' || error.code === 'ECONNREFUSED') {
        throw new Error(
          'No se puede conectar al servidor. Verifica que el backend esté activo.'
        );
      }

      // Preservar la respuesta original del backend (401, 423, etc.)
      if (error.response) {
        throw error;
      }

      throw new Error('Error de conexión con el servidor.');
    }
  },

  /**
   * Cerrar sesión.
   */
  async logout() {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Error en logout:', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
    }
  },

  /**
   * Verificar si hay un token válido (no expirado).
   * @returns {boolean}
   */
  estaAutenticado() {
    const token = localStorage.getItem('token');
    if (!token) return false;

    try {
      // Decodificar payload del JWT (sin librería)
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  },

  /**
   * Obtener el usuario actual desde localStorage.
   * @returns {object|null}
   */
  obtenerUsuarioActual() {
    const usuario = localStorage.getItem('usuario');
    return usuario ? JSON.parse(usuario) : null;
  },

  /**
   * Obtener el token actual.
   * @returns {string|null}
   */
  obtenerToken() {
    return localStorage.getItem('token');
  },
};

export default servicioAuth;
