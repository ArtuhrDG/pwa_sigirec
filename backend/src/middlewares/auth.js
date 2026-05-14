// =============================================================================
// Middleware de Autenticación JWT
// =============================================================================

import jwt from 'jsonwebtoken';
import env from '../config/env.js';

/**
 * Verifica el token JWT en el header Authorization.
 * Si es válido, agrega req.usuario con los datos decodificados.
 */
const auth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Token de autenticación no proporcionado.',
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, env.JWT_SECRET);

    req.usuario = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        ok: false,
        mensaje: 'Sesión expirada. Inicie sesión nuevamente.',
      });
    }
    return res.status(401).json({
      ok: false,
      mensaje: 'Token inválido.',
    });
  }
};

export default auth;
