// =============================================================================
// Controlador de Autenticación - SIGIREC
// =============================================================================

import servicioAuth from '../services/servicioAuth.js';

const controladorAuth = {
  /**
   * POST /api/auth/login
   * Iniciar sesión.
   */
  async login(req, res) {
    try {
      const { nombre_usuario, contrasena } = req.body;

      if (!nombre_usuario || !contrasena) {
        return res.status(400).json({
          ok: false,
          mensaje: 'Usuario y contraseña son requeridos.',
        });
      }

      const resultado = await servicioAuth.login(nombre_usuario, contrasena);

      return res.status(200).json({
        ok: true,
        mensaje: 'Inicio de sesión exitoso.',
        datos: resultado,
      });
    } catch (error) {
      // Cuenta bloqueada (HTTP 423)
      if (error.message.startsWith('CUENTA_BLOQUEADA:')) {
        const partes = error.message.split(':');
        const minutosRestantes = parseInt(partes[1]);
        const bloqueadoHasta = partes.slice(2).join(':');

        const fechaDesbloqueo = new Date(bloqueadoHasta);
        const horaFormateada = fechaDesbloqueo.toLocaleString('es-EC', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });

        return res.status(423).json({
          ok: false,
          mensaje:
            `Su cuenta ha sido BLOQUEADA temporalmente por seguridad.\n\n` +
            `⏰ Podrá volver a intentar después de las ${horaFormateada}\n` +
            `⏳ Tiempo restante: ~${minutosRestantes} minuto${minutosRestantes === 1 ? '' : 's'}\n\n` +
            `💡 Si olvidó su contraseña, use "¿Olvidaste tu contraseña?" para reestablecerla.`,
          bloqueada: true,
          minutosRestantes,
        });
      }

      // Credenciales incorrectas (HTTP 401)
      if (error.message.startsWith('CREDENCIALES_INCORRECTAS:')) {
        const intentosRestantes = parseInt(error.message.split(':')[1]);
        const mensaje =
          intentosRestantes > 0
            ? `Credenciales incorrectas. Te ${intentosRestantes === 1 ? 'queda' : 'quedan'} ${intentosRestantes} intento${intentosRestantes === 1 ? '' : 's'} antes del bloqueo.`
            : 'Credenciales incorrectas.';

        return res.status(401).json({
          ok: false,
          mensaje,
          intentosRestantes,
        });
      }

      // Usuario inactivo (HTTP 403)
      if (error.message === 'USUARIO_INACTIVO') {
        return res.status(403).json({
          ok: false,
          mensaje: 'Usuario inactivo. Contacte al administrador.',
        });
      }

      console.error('❌ Error en login:', error.message);
      return res.status(500).json({
        ok: false,
        mensaje: 'Error en el servidor.',
      });
    }
  },

  /**
   * POST /api/auth/verificar
   * Verificar si un token JWT sigue válido.
   */
  async verificarToken(req, res) {
    try {
      const token = req.headers.authorization?.split(' ')[1];

      if (!token) {
        return res.status(401).json({
          ok: false,
          mensaje: 'Token no proporcionado.',
        });
      }

      const decodificado = await servicioAuth.verificarToken(token);

      return res.status(200).json({ ok: true, datos: decodificado });
    } catch (error) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Token inválido o expirado.',
      });
    }
  },

  /**
   * POST /api/auth/logout
   * Cerrar sesión (registra la acción).
   */
  async logout(req, res) {
    return res.status(200).json({
      ok: true,
      mensaje: 'Sesión cerrada exitosamente.',
    });
  },
};

export default controladorAuth;
