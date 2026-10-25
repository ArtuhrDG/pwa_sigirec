// =============================================================================
// Store de Autenticación (Zustand)
// =============================================================================
// Maneja el estado global de autenticación: usuario, token, roles, cargo

import { create } from 'zustand';

const useAuthStore = create((set, get) => ({
  // Estado
  usuario: JSON.parse(localStorage.getItem('usuario')) || null,
  token: localStorage.getItem('token') || null,
  isAuthenticated: !!localStorage.getItem('token'),

  // =============================================================================
  // Acciones
  // =============================================================================

  /**
   * Establece los datos de sesión después de un login exitoso.
   */
  login: (usuario, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('usuario', JSON.stringify(usuario));
    set({ usuario, token, isAuthenticated: true });
  },

  /**
   * Cierra la sesión y limpia todos los datos.
   */
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    set({ usuario: null, token: null, isAuthenticated: false });
  },

  /**
   * Actualiza los datos del usuario en el store y localStorage.
   */
  actualizarUsuario: (datosActualizados) => {
    const usuarioActual = get().usuario;
    const usuarioActualizado = { ...usuarioActual, ...datosActualizados };
    localStorage.setItem('usuario', JSON.stringify(usuarioActualizado));
    set({ usuario: usuarioActualizado });
  },

  /**
   * Verifica si el usuario tiene alguno de los roles especificados.
   * @param  {...string} roles - Roles a verificar
   * @returns {boolean}
   */
  tieneRol: (...roles) => {
    const usuario = get().usuario;
    if (!usuario || !usuario.roles) return false;
    return usuario.roles.some((rol) => roles.includes(rol));
  },

  /**
   * Verifica si el usuario tiene alguno de los cargos directivos especificados.
   * Los administradores pasan cualquier verificación de cargo.
   * @param  {...string} cargos - Cargos a verificar
   * @returns {boolean}
   */
  tieneCargo: (...cargos) => {
    const usuario = get().usuario;
    if (!usuario) return false;
    if (usuario.roles && usuario.roles.includes('administrador')) return true;
    
    const cargosFinales = [...cargos];
    if (cargosFinales.includes('presidente') && !cargosFinales.includes('vicepresidente')) {
      cargosFinales.push('vicepresidente');
    }
    
    return usuario.cargo && cargosFinales.includes(usuario.cargo);
  },
}));

export default useAuthStore;
