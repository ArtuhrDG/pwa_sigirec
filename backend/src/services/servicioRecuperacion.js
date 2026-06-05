// =============================================================================
// Servicio de Recuperación de Contraseña - SIGIREC
// =============================================================================

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma.js';
import servicioEmail from './servicioEmail.js';

const servicioRecuperacion = {
  /**
   * Obtener el correo enmascarado de un usuario por su nombre de usuario.
   * Ejemplo: ju**@gm***.com
   * @param {string} nombreUsuario
   * @returns {Promise<{encontrado: boolean, correoEnmascarado?: string, mensaje: string}>}
   */
  async obtenerCorreoPorUsuario(nombreUsuario) {
    try {
      const usuario = await prisma.usuario.findUnique({
        where: { nombre_usuario: nombreUsuario },
        select: {
          id_usuario: true,
          estado: true,
          comunero: {
            select: { correo_electronico: true },
          },
        },
      });

      if (!usuario || usuario.estado !== 'activo') {
        return {
          encontrado: false,
          mensaje: 'No se encontró una cuenta con ese nombre de usuario.',
        };
      }

      const correo = usuario.comunero?.correo_electronico;
      if (!correo) {
        return {
          encontrado: false,
          mensaje: 'La cuenta no tiene un correo electrónico registrado.',
        };
      }

      return {
        encontrado: true,
        correoEnmascarado: this._enmascararCorreo(correo),
        mensaje: 'Correo encontrado.',
      };
    } catch (error) {
      console.error('❌ Error en obtenerCorreoPorUsuario:', error.message);
      return {
        encontrado: false,
        mensaje: 'Error al buscar el correo asociado.',
      };
    }
  },

  /**
   * Enmascarar correo: ju**@gm***.com
   */
  _enmascararCorreo(correo) {
    const [local, dominio] = correo.split('@');
    const [domNombre, ...domExt] = dominio.split('.');
    const localEnmascarado =
      local.length <= 2
        ? local[0] + '*'
        : local.substring(0, 2) + '*'.repeat(Math.min(local.length - 2, 4));
    const domEnmascarado =
      domNombre.length <= 2
        ? domNombre[0] + '*'
        : domNombre.substring(0, 2) + '*'.repeat(Math.min(domNombre.length - 2, 3));
    return `${localEnmascarado}@${domEnmascarado}.${domExt.join('.')}`;
  },

  /**
   * Solicitar recuperación usando el nombre de usuario.
   * Busca el email del comunero y envía el enlace.
   * @param {string} nombreUsuario
   * @returns {Promise<{exito: boolean, mensaje: string, correoEnmascarado?: string, sinCorreo?: boolean}>}
   */
  async solicitarRecuperacionPorUsuario(nombreUsuario, emailConfirmacion) {
    try {
      const usuario = await prisma.usuario.findUnique({
        where: { nombre_usuario: nombreUsuario },
        select: {
          id_usuario: true,
          nombre_usuario: true,
          estado: true,
          comunero: {
            select: { correo_electronico: true },
          },
        },
      });

      if (!usuario || usuario.estado !== 'activo') {
        return {
          exito: false,
          mensaje: 'No se encontró una cuenta activa con ese nombre de usuario.',
        };
      }

      if (!usuario.comunero?.correo_electronico) {
        return {
          exito: false,
          sinCorreo: true,
          mensaje: 'La cuenta no tiene un correo electrónico registrado.',
        };
      }

      const email = usuario.comunero.correo_electronico;

      if (!emailConfirmacion || emailConfirmacion.trim().toLowerCase() !== email.toLowerCase()) {
        return {
          exito: false,
          mensaje: 'El correo electrónico ingresado no coincide con el registrado.',
        };
      }

      const correoEnmascarado = this._enmascararCorreo(email);

      // Invalidar tokens anteriores
      await prisma.tokenRecuperacion.updateMany({
        where: {
          id_usuario: usuario.id_usuario,
          usado: false,
          fecha_expiracion: { gt: new Date() },
        },
        data: { usado: true },
      });

      // Generar token seguro
      const token = crypto.randomBytes(32).toString('hex');
      const fechaExpiracion = new Date();
      fechaExpiracion.setMinutes(fechaExpiracion.getMinutes() + 10);

      await prisma.tokenRecuperacion.create({
        data: {
          id_usuario: usuario.id_usuario,
          token,
          fecha_expiracion: fechaExpiracion,
          usado: false,
        },
      });

      console.log(`🔑 Token de recuperación generado para: ${usuario.nombre_usuario}`);

      await servicioEmail.enviarCorreoRecuperacion(
        email,
        usuario.nombre_usuario,
        token
      );

      return {
        exito: true,
        correoEnmascarado,
        mensaje: 'Se ha enviado un enlace de recuperación a tu correo electrónico.',
      };
    } catch (error) {
      console.error('❌ Error en solicitarRecuperacionPorUsuario:', error.message);
      return {
        exito: false,
        mensaje: 'Hubo un error al procesar tu solicitud. Intenta nuevamente.',
      };
    }
  },

  /**
   * Solicitar recuperación enviando el enlace a un correo alternativo.
   * No modifica el correo registrado del comunero.
   * @param {string} nombreUsuario
   * @param {string} correoAlternativo
   * @returns {Promise<{exito: boolean, mensaje: string}>}
   */
  async solicitarRecuperacionCorreoAlternativo(nombreUsuario, correoAlternativo) {
    try {
      const usuario = await prisma.usuario.findUnique({
        where: { nombre_usuario: nombreUsuario },
        select: {
          id_usuario: true,
          nombre_usuario: true,
          estado: true,
        },
      });

      if (!usuario || usuario.estado !== 'activo') {
        return {
          exito: true,
          mensaje: 'Si el usuario existe, recibirás instrucciones en el correo proporcionado.',
        };
      }

      const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!regexEmail.test(correoAlternativo)) {
        return {
          exito: false,
          mensaje: 'El formato del correo electrónico no es válido.',
        };
      }

      // Invalidar tokens anteriores
      await prisma.tokenRecuperacion.updateMany({
        where: {
          id_usuario: usuario.id_usuario,
          usado: false,
          fecha_expiracion: { gt: new Date() },
        },
        data: { usado: true },
      });

      const token = crypto.randomBytes(32).toString('hex');
      const fechaExpiracion = new Date();
      fechaExpiracion.setMinutes(fechaExpiracion.getMinutes() + 10);

      await prisma.tokenRecuperacion.create({
        data: {
          id_usuario: usuario.id_usuario,
          token,
          fecha_expiracion: fechaExpiracion,
          usado: false,
        },
      });

      console.log(`🔑 Token alternativo para: ${usuario.nombre_usuario} → ${correoAlternativo}`);

      await servicioEmail.enviarCorreoRecuperacion(
        correoAlternativo,
        usuario.nombre_usuario,
        token
      );

      const correoEnmascarado = this._enmascararCorreo(correoAlternativo);

      return {
        exito: true,
        correoEnmascarado,
        mensaje: 'Se ha enviado un enlace de recuperación al correo alternativo.',
      };
    } catch (error) {
      console.error('❌ Error en solicitarRecuperacionCorreoAlternativo:', error.message);
      return {
        exito: false,
        mensaje: 'Hubo un error al procesar tu solicitud. Intenta nuevamente.',
      };
    }
  },

  /**
   * Solicitar recuperación de contraseña por email.
   * Busca al comunero por email, genera token y envía correo.
   * Por seguridad, siempre retorna el mismo mensaje (exista o no el email).
   * @param {string} email
   * @returns {Promise<{exito: boolean, mensaje: string}>}
   */
  async solicitarRecuperacion(email) {
    try {
      const mensajeGenerico =
        'Si el correo está registrado, recibirás un enlace de recuperación en los próximos minutos.';

      // Buscar comunero con ese email → obtener su usuario
      const comunero = await prisma.comunero.findFirst({
        where: { correo_electronico: email, estado: 'activo' },
        include: {
          usuario: {
            select: {
              id_usuario: true,
              nombre_usuario: true,
              estado: true,
            },
          },
        },
      });

      // Si no existe o no tiene usuario, retornar mensaje genérico (seguridad)
      if (!comunero || !comunero.usuario) {
        console.log(`⚠️ Recuperación para email no vinculado: ${email}`);
        return { exito: true, mensaje: mensajeGenerico };
      }

      if (comunero.usuario.estado !== 'activo') {
        console.log(`⚠️ Recuperación para usuario inactivo: ${email}`);
        return { exito: true, mensaje: mensajeGenerico };
      }

      // Invalidar tokens anteriores no usados
      await prisma.tokenRecuperacion.updateMany({
        where: {
          id_usuario: comunero.usuario.id_usuario,
          usado: false,
          fecha_expiracion: { gt: new Date() },
        },
        data: { usado: true },
      });

      // Generar token seguro
      const token = crypto.randomBytes(32).toString('hex');
      const fechaExpiracion = new Date();
      fechaExpiracion.setMinutes(fechaExpiracion.getMinutes() + 10);

      // Guardar token en BD
      await prisma.tokenRecuperacion.create({
        data: {
          id_usuario: comunero.usuario.id_usuario,
          token,
          fecha_expiracion: fechaExpiracion,
          usado: false,
        },
      });

      console.log(`🔑 Token de recuperación generado para: ${comunero.usuario.nombre_usuario}`);

      // Enviar correo
      await servicioEmail.enviarCorreoRecuperacion(
        email,
        comunero.usuario.nombre_usuario,
        token
      );

      return { exito: true, mensaje: mensajeGenerico };
    } catch (error) {
      console.error('❌ Error en solicitarRecuperacion:', error.message);
      return {
        exito: false,
        mensaje: 'Hubo un error al procesar tu solicitud. Intenta nuevamente.',
      };
    }
  },

  /**
   * Validar un token de recuperación.
   * @param {string} token
   * @returns {Promise<{valido: boolean, usuario?: object, mensaje: string}>}
   */
  async validarToken(token) {
    try {
      const tokenData = await prisma.tokenRecuperacion.findUnique({
        where: { token },
        include: {
          usuario: {
            select: {
              id_usuario: true,
              nombre_usuario: true,
              estado: true,
            },
          },
        },
      });

      if (!tokenData) {
        return { valido: false, mensaje: 'El enlace de recuperación no es válido.' };
      }

      if (tokenData.usado) {
        return {
          valido: false,
          mensaje: 'Este enlace ya fue utilizado. Solicita uno nuevo.',
        };
      }

      if (new Date() > tokenData.fecha_expiracion) {
        await prisma.tokenRecuperacion.update({
          where: { id_token_recuperacion: tokenData.id_token_recuperacion },
          data: { usado: true },
        });
        return {
          valido: false,
          mensaje: 'Este enlace ha expirado. Solicita uno nuevo.',
        };
      }

      if (tokenData.usuario.estado !== 'activo') {
        return {
          valido: false,
          mensaje: 'La cuenta de usuario está inactiva. Contacta al administrador.',
        };
      }

      return {
        valido: true,
        usuario: tokenData.usuario,
        mensaje: 'Token válido.',
      };
    } catch (error) {
      console.error('❌ Error en validarToken:', error.message);
      return { valido: false, mensaje: 'Error al validar el token.' };
    }
  },

  /**
   * Restablecer la contraseña usando un token válido.
   * @param {string} token
   * @param {string} nuevaContrasena
   * @returns {Promise<{exito: boolean, mensaje: string}>}
   */
  async restablecerContrasena(token, nuevaContrasena) {
    try {
      // Validar token
      const validacion = await this.validarToken(token);
      if (!validacion.valido) {
        return { exito: false, mensaje: validacion.mensaje };
      }

      const usuario = validacion.usuario;

      // Validar nueva contraseña
      if (!nuevaContrasena || nuevaContrasena.length < 8) {
        return {
          exito: false,
          mensaje: 'La contraseña debe tener al menos 8 caracteres.',
        };
      }

      if (!/[a-zA-Z]/.test(nuevaContrasena) || !/\d/.test(nuevaContrasena)) {
        return {
          exito: false,
          mensaje: 'La contraseña debe contener al menos una letra y un número.',
        };
      }

      // Hash de la nueva contraseña
      const sal = await bcrypt.genSalt(10);
      const contrasenaHash = await bcrypt.hash(nuevaContrasena, sal);

      // Actualizar contraseña y resetear bloqueo
      await prisma.usuario.update({
        where: { id_usuario: usuario.id_usuario },
        data: {
          contrasena_hash: contrasenaHash,
          intentos_fallidos: 0,
          bloqueado_hasta: null,
        },
      });

      // Marcar token como usado
      await prisma.tokenRecuperacion.update({
        where: { token },
        data: { usado: true },
      });

      console.log(`✅ Contraseña restablecida para: ${usuario.nombre_usuario}`);

      // Enviar correo de confirmación (buscar email del comunero)
      try {
        const datosUsuario = await prisma.usuario.findUnique({
          where: { id_usuario: usuario.id_usuario },
          include: { comunero: { select: { correo_electronico: true } } },
        });
        if (datosUsuario?.comunero?.correo_electronico) {
          await servicioEmail.enviarConfirmacionCambio(
            datosUsuario.comunero.correo_electronico,
            usuario.nombre_usuario
          );
        }
      } catch (errorEmail) {
        console.warn('⚠️ No se pudo enviar correo de confirmación:', errorEmail.message);
      }

      return {
        exito: true,
        mensaje: 'Tu contraseña ha sido restablecida exitosamente. Ya puedes iniciar sesión.',
      };
    } catch (error) {
      console.error('❌ Error en restablecerContrasena:', error.message);
      return {
        exito: false,
        mensaje: 'Hubo un error al restablecer la contraseña. Intenta nuevamente.',
      };
    }
  },
};

export default servicioRecuperacion;
