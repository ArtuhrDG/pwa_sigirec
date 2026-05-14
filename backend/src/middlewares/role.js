// =============================================================================
// Middleware de Verificación de Roles
// =============================================================================

/**
 * Verifica que el usuario tenga al menos uno de los roles permitidos.
 * Debe usarse después del middleware de autenticación (auth).
 *
 * @param  {...string} rolesPermitidos - Roles que tienen acceso
 * @returns {Function} Middleware de Express
 *
 * @example
 * router.get('/ruta', auth, verificarRol('presidente', 'administrador'), controller);
 */
const verificarRol = (...rolesPermitidos) => {
  return (req, res, next) => {
    if (!req.usuario || !req.usuario.roles) {
      return res.status(403).json({
        ok: false,
        mensaje: 'Acceso denegado. No se encontraron roles.',
      });
    }

    const tieneRol = req.usuario.roles.some((rol) =>
      rolesPermitidos.includes(rol)
    );

    if (!tieneRol) {
      return res.status(403).json({
        ok: false,
        mensaje: 'No tiene permisos para acceder a este recurso.',
      });
    }

    next();
  };
};

export default verificarRol;
