// =============================================================================
// Middleware de Verificación de Cargos Directivos
// =============================================================================

/**
 * Verifica que el usuario tenga el cargo directivo requerido (o sea admin).
 * Los cargos se obtienen de t_directivas y se incluyen en el JWT en el login.
 * No realiza consultas a la BD - usa el payload del JWT.
 *
 * @param  {...string} cargosPermitidos - Cargos con acceso (presidente, tesorero, etc.)
 * @returns {Function} Middleware de Express
 *
 * @example
 * router.get('/ruta', auth, verificarRol('administrador', 'directivo'), verificarCargo('presidente'), controller);
 */
const verificarCargo = (...cargosPermitidos) => {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(403).json({
        ok: false,
        mensaje: 'Acceso denegado.',
      });
    }

    // Administrador pasa cualquier verificación de cargo
    if (req.usuario.roles && req.usuario.roles.includes('administrador')) {
      return next();
    }

    const cargosFinales = [...cargosPermitidos];
    if (cargosFinales.includes('presidente') && !cargosFinales.includes('vicepresidente')) {
      cargosFinales.push('vicepresidente');
    }

    // Verificar cargo del usuario contra los permitidos
    if (req.usuario.cargo && cargosFinales.includes(req.usuario.cargo)) {
      return next();
    }

    return res.status(403).json({
      ok: false,
      mensaje: 'No tiene permisos para acceder a este recurso.',
    });
  };
};

export default verificarCargo;
