// =============================================================================
// Servicio de Registro - SIGIREC (Frontend)
// =============================================================================

import api from './api';

const servicioRegistro = {
  /**
   * Verificar si una cédula pertenece a un comunero activo.
   * @param {string} cedula
   * @returns {Promise<object>}
   */
  async verificarComunero(cedula) {
    try {
      const respuesta = await api.post('/registro/verificar-comunero', { cedula });
      return respuesta.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.mensaje ||
          'Error al verificar la cédula. Intente nuevamente.'
      );
    }
  },

  /**
   * Registrar un nuevo usuario.
   * @param {object} datos - { cedula, nombre_usuario, contrasena, confirmar_contrasena }
   * @returns {Promise<object>}
   */
  async registrarUsuario(datos) {
    try {
      const respuesta = await api.post('/registro/registrar', datos);
      return respuesta.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.mensaje ||
          'Error al registrar el usuario. Intente nuevamente.'
      );
    }
  },
};

export default servicioRegistro;
