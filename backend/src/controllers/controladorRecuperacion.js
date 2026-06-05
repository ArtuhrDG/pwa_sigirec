// =============================================================================
// Controlador de Recuperación de Contraseña - SIGIREC
// =============================================================================

import servicioRecuperacion from '../services/servicioRecuperacion.js';

const controladorRecuperacion = {
  /**
   * GET /api/recuperacion/obtener-correo/:nombreUsuario
   * Obtener correo enmascarado de un usuario por su nombre de usuario.
   */
  async obtenerCorreoPorUsuario(req, res) {
    try {
      const { nombreUsuario } = req.params;

      if (!nombreUsuario || !nombreUsuario.trim()) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El nombre de usuario es requerido.',
        });
      }

      const resultado = await servicioRecuperacion.obtenerCorreoPorUsuario(nombreUsuario.trim());

      if (resultado.encontrado) {
        return res.status(200).json({
          ok: true,
          correoEnmascarado: resultado.correoEnmascarado,
          mensaje: resultado.mensaje,
        });
      }

      return res.status(404).json({
        ok: false,
        mensaje: resultado.mensaje,
      });
    } catch (error) {
      console.error('❌ Error en obtenerCorreoPorUsuario:', error.message);
      return res.status(500).json({
        ok: false,
        mensaje: 'Error en el servidor. Intenta nuevamente.',
      });
    }
  },

  /**
   * POST /api/recuperacion/solicitar-por-usuario
   * Solicitar enlace de recuperación usando el nombre de usuario.
   */
  async solicitarPorUsuario(req, res) {
    try {
      const { nombreUsuario, emailConfirmacion } = req.body;

      if (!nombreUsuario || !nombreUsuario.trim()) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El nombre de usuario es requerido.',
        });
      }

      if (!emailConfirmacion || !emailConfirmacion.trim()) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El correo electrónico de confirmación es requerido.',
        });
      }

      const resultado = await servicioRecuperacion.solicitarRecuperacionPorUsuario(
        nombreUsuario.trim(),
        emailConfirmacion.trim()
      );

      if (resultado.exito) {
        return res.status(200).json({
          ok: true,
          mensaje: resultado.mensaje,
          correoEnmascarado: resultado.correoEnmascarado || null,
        });
      }

      return res.status(400).json({
        ok: false,
        mensaje: resultado.mensaje,
        sinCorreo: resultado.sinCorreo || false,
      });
    } catch (error) {
      console.error('❌ Error en solicitarPorUsuario:', error.message);
      return res.status(500).json({
        ok: false,
        mensaje: 'Error en el servidor. Intenta nuevamente.',
      });
    }
  },

  /**
   * POST /api/recuperacion/solicitar-correo-alternativo
   * Solicitar enlace de recuperación a un correo alternativo.
   */
  async solicitarCorreoAlternativo(req, res) {
    try {
      const { nombreUsuario, correoAlternativo } = req.body;

      if (!nombreUsuario || !nombreUsuario.trim()) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El nombre de usuario es requerido.',
        });
      }

      if (!correoAlternativo || !correoAlternativo.trim()) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El correo alternativo es requerido.',
        });
      }

      const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!regexEmail.test(correoAlternativo)) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El formato del correo electrónico no es válido.',
        });
      }

      const resultado = await servicioRecuperacion.solicitarRecuperacionCorreoAlternativo(
        nombreUsuario.trim(),
        correoAlternativo.trim()
      );

      return res.status(200).json({
        ok: resultado.exito,
        mensaje: resultado.mensaje,
        correoEnmascarado: resultado.correoEnmascarado || null,
      });
    } catch (error) {
      console.error('❌ Error en solicitarCorreoAlternativo:', error.message);
      return res.status(500).json({
        ok: false,
        mensaje: 'Error en el servidor. Intenta nuevamente.',
      });
    }
  },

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
