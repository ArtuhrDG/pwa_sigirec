// =============================================================================
// Controlador de Registro - SIGIREC
// =============================================================================

import servicioRegistro from '../services/servicioRegistro.js';

const controladorRegistro = {
  /**
   * POST /api/registro/verificar-comunero
   * Verificar si una cédula pertenece a un comunero activo sin usuario.
   */
  async verificarComunero(req, res) {
    try {
      const { cedula } = req.body;

      if (!cedula) {
        return res.status(400).json({
          ok: false,
          mensaje: 'La cédula es requerida.',
        });
      }

      const resultado = await servicioRegistro.verificarComunero(cedula.trim());

      if (resultado.existe) {
        return res.status(200).json({
          ok: true,
          existe: true,
          comunero: resultado.comunero,
        });
      }

      return res.status(200).json({
        ok: true,
        existe: false,
        mensaje: resultado.mensaje,
      });
    } catch (error) {
      console.error('❌ Error en verificarComunero:', error.message);
      return res.status(500).json({
        ok: false,
        mensaje: 'Error al verificar la cédula. Intente nuevamente.',
      });
    }
  },

  /**
   * POST /api/registro/registrar
   * Registrar un nuevo usuario asociado a un comunero.
   */
  async registrarUsuario(req, res) {
    try {
      const {
        cedula,
        nombre_usuario,
        contrasena,
        confirmar_contrasena,
      } = req.body;

      // Validar campos requeridos
      if (!cedula || !nombre_usuario || !contrasena || !confirmar_contrasena) {
        return res.status(400).json({
          ok: false,
          mensaje: 'Todos los campos son requeridos.',
        });
      }

      // Validar que las contraseñas coincidan
      if (contrasena !== confirmar_contrasena) {
        return res.status(400).json({
          ok: false,
          mensaje: 'Las contraseñas no coinciden.',
        });
      }

      // Validar nombre de usuario (mínimo 4 caracteres)
      if (nombre_usuario.length < 4) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El nombre de usuario debe tener al menos 4 caracteres.',
        });
      }

      // Solo minúsculas, números y signos (. _ -)
      if (!/^[a-z0-9._-]+$/.test(nombre_usuario)) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El nombre de usuario solo puede contener letras minúsculas, números y los signos: . _ -',
        });
      }

      // No solo números
      if (/^[0-9]+$/.test(nombre_usuario)) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El nombre de usuario no puede contener solo números.',
        });
      }

      // Al menos una letra
      if (!/[a-z]/.test(nombre_usuario)) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El nombre de usuario debe contener al menos una letra.',
        });
      }

      // Validar contraseña (mínimo 8 caracteres)
      if (contrasena.length < 8) {
        return res.status(400).json({
          ok: false,
          mensaje: 'La contraseña debe tener al menos 8 caracteres.',
        });
      }

      // No solo números
      if (/^[0-9]+$/.test(contrasena)) {
        return res.status(400).json({
          ok: false,
          mensaje: 'La contraseña no puede contener solo números.',
        });
      }

      // Al menos una letra y un número
      if (!/[a-zA-Z]/.test(contrasena) || !/[0-9]/.test(contrasena)) {
        return res.status(400).json({
          ok: false,
          mensaje: 'La contraseña debe contener al menos una letra y un número.',
        });
      }

      // Registrar usuario
      const nuevoUsuario = await servicioRegistro.registrarUsuario({
        cedula: cedula.trim(),
        nombreUsuario: nombre_usuario.trim().toLowerCase(),
        contrasena,
      });

      return res.status(201).json({
        ok: true,
        mensaje: 'Usuario registrado exitosamente.',
        usuario: nuevoUsuario,
      });
    } catch (error) {
      console.error('❌ Error en registrarUsuario:', error.message);

      // Errores de negocio conocidos
      const erroresConocidos = ['ya está en uso', 'ya tiene un usuario', 'No se encontró', 'inactivo', 'rol Comunero'];
      if (erroresConocidos.some((e) => error.message.includes(e))) {
        return res.status(400).json({ ok: false, mensaje: error.message });
      }

      return res.status(500).json({
        ok: false,
        mensaje: 'Error al registrar el usuario. Intente nuevamente.',
      });
    }
  },
};

export default controladorRegistro;
