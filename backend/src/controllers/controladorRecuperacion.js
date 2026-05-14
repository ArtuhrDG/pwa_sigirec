// =============================================================================
// Controlador de Recuperación de Contraseña - SIGIREC
// =============================================================================

import servicioRecuperacion from '../services/servicioRecuperacion.js';

const controladorRecuperacion = {
  /**
   * POST /api/recuperacion/solicitar
   * Solicitar enlace de recuperación por email.
   */
  async solicitarRecuperacion(req, res) {
    try {
      const { email } = req.body;

      if (!email || !email.trim()) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El correo electrónico es requerido.',
        });
      }

      // Validar formato de email
      const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!regexEmail.test(email)) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El formato del correo electrónico no es válido.',
        });
      }

      const resultado = await servicioRecuperacion.solicitarRecuperacion(email.trim());

      return res.status(200).json({
        ok: resultado.exito,
        mensaje: resultado.mensaje,
      });
    } catch (error) {
      console.error('❌ Error en solicitarRecuperacion:', error.message);
      return res.status(500).json({
        ok: false,
        mensaje: 'Error en el servidor. Intenta nuevamente.',
      });
    }
  },

  /**
   * GET /api/recuperacion/validar/:token
   * Validar un token de recuperación.
   */
  async validarToken(req, res) {
    try {
      const { token } = req.params;

      if (!token) {
        return res.status(400).json({
          valido: false,
          mensaje: 'Token no proporcionado.',
        });
      }

      const resultado = await servicioRecuperacion.validarToken(token);

      if (resultado.valido) {
        return res.status(200).json({
          valido: true,
          mensaje: 'Token válido.',
          nombreUsuario: resultado.usuario.nombre_usuario,
        });
      }

      return res.status(400).json({
        valido: false,
        mensaje: resultado.mensaje,
      });
    } catch (error) {
      console.error('❌ Error en validarToken:', error.message);
      return res.status(500).json({
        valido: false,
        mensaje: 'Error en el servidor.',
      });
    }
  },

  /**
   * POST /api/recuperacion/restablecer
   * Restablecer contraseña con token válido.
   */
  async restablecerContrasena(req, res) {
    try {
      const { token, nueva_contrasena, confirmar_contrasena } = req.body;

      if (!token || !nueva_contrasena || !confirmar_contrasena) {
        return res.status(400).json({
          ok: false,
          mensaje: 'Todos los campos son requeridos.',
        });
      }

      if (nueva_contrasena !== confirmar_contrasena) {
        return res.status(400).json({
          ok: false,
          mensaje: 'Las contraseñas no coinciden.',
        });
      }

      if (nueva_contrasena.length < 8) {
        return res.status(400).json({
          ok: false,
          mensaje: 'La contraseña debe tener al menos 8 caracteres.',
        });
      }

      if (!/[a-zA-Z]/.test(nueva_contrasena) || !/\d/.test(nueva_contrasena)) {
        return res.status(400).json({
          ok: false,
          mensaje: 'La contraseña debe contener al menos una letra y un número.',
        });
      }

      const resultado = await servicioRecuperacion.restablecerContrasena(
        token,
        nueva_contrasena
      );

      if (resultado.exito) {
        return res.status(200).json({ ok: true, mensaje: resultado.mensaje });
      }

      return res.status(400).json({ ok: false, mensaje: resultado.mensaje });
    } catch (error) {
      console.error('❌ Error en restablecerContrasena:', error.message);
      return res.status(500).json({
        ok: false,
        mensaje: 'Error en el servidor. Intenta nuevamente.',
      });
    }
  },
};

export default controladorRecuperacion;
