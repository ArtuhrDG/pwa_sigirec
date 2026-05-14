// =============================================================================
// Middleware de Manejo Global de Errores
// =============================================================================

import env from '../config/env.js';

/**
 * Middleware centralizado de manejo de errores.
 * Captura errores lanzados en controladores y middlewares.
 */
const errorHandler = (err, req, res, _next) => {
  console.error('❌ Error:', err.message);

  if (env.isDev) {
    console.error(err.stack);
  }

  // Errores de validación de Prisma
  if (err.code === 'P2002') {
    const campo = err.meta?.target?.join(', ') || 'campo';
    return res.status(409).json({
      ok: false,
      mensaje: `Ya existe un registro con el mismo valor en: ${campo}.`,
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      ok: false,
      mensaje: 'Registro no encontrado.',
    });
  }

  // Errores de validación de express-validator
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      ok: false,
      mensaje: 'El cuerpo de la petición no es JSON válido.',
    });
  }

  // Error genérico
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    ok: false,
    mensaje: err.message || 'Error interno del servidor.',
    ...(env.isDev && { stack: err.stack }),
  });
};

export default errorHandler;
