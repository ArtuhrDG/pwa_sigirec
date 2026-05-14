// =============================================================================
// Servicio de Email - SIGIREC
// =============================================================================

import nodemailer from 'nodemailer';
import env from '../config/env.js';

class ServicioEmail {
  constructor() {
    this.transportador = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: env.EMAIL_USER,
        pass: env.EMAIL_PASSWORD,
      },
    });

    this.verificarConexion();
  }

  /**
   * Verificar que la configuración del correo es válida.
   */
  async verificarConexion() {
    try {
      await this.transportador.verify();
      console.log('✅ Servicio de correo electrónico configurado correctamente');
    } catch (error) {
      console.warn(
        '⚠️ Correo no configurado (EMAIL_USER/EMAIL_PASSWORD faltantes):',
        error.message
      );
    }
  }

  /**
   * Enviar correo de recuperación de contraseña.
   * @param {string} email
   * @param {string} nombreUsuario
   * @param {string} token
   */
  async enviarCorreoRecuperacion(email, nombreUsuario, token) {
    const urlRecuperacion = `${env.FRONTEND_URL}/restablecer-contrasena/${token}`;

    const opcionesCorreo = {
      from: `"SIGIREC - Gestión Comunitaria" <${env.EMAIL_USER}>`,
      to: email,
      subject: '🔒 Recuperación de Contraseña - SIGIREC',
      html: `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
            .contenedor { background-color: #f9f9f9; border-radius: 10px; padding: 30px; }
            .encabezado { background: linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%); color: white; padding: 20px; border-radius: 10px 10px 0 0; text-align: center; margin: -30px -30px 30px -30px; }
            .contenido { background-color: white; padding: 30px; border-radius: 10px; }
            .boton { display: inline-block; background-color: #2563eb; color: white !important; padding: 15px 40px; text-decoration: none; border-radius: 8px; font-weight: bold; text-align: center; margin: 20px 0; }
            .advertencia { background-color: #FEF3C7; border-left: 4px solid #F59E0B; padding: 15px; margin: 20px 0; border-radius: 5px; }
            .info { background-color: #DBEAFE; border-left: 4px solid #2563eb; padding: 15px; margin: 20px 0; border-radius: 5px; }
            .pie { text-align: center; color: #666; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; }
          </style>
        </head>
        <body>
          <div class="contenedor">
            <div class="encabezado">
              <h1>🔒 Recuperación de Contraseña</h1>
              <p style="margin: 5px 0 0 0; font-size: 14px;">SIGIREC - Sistema de Gestión Integral de Recaudación Comunitaria</p>
            </div>
            <div class="contenido">
              <h2 style="color: #1d4ed8; margin-top: 0;">Hola, ${nombreUsuario}</h2>
              <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en SIGIREC.</p>
              <p>Si <strong>NO solicitaste</strong> este cambio, simplemente ignora este correo.</p>
              <div class="info">
                <p style="margin: 0;"><strong>⏰ Este enlace expirará en 10 minutos</strong></p>
              </div>
              <div style="text-align: center;">
                <a href="${urlRecuperacion}" class="boton">🔑 Restablecer Contraseña</a>
              </div>
              <p style="font-size: 14px; color: #666;">Si el botón no funciona, copia y pega este enlace:</p>
              <div style="background-color: #F3F4F6; padding: 10px; border-radius: 5px; word-break: break-all; font-size: 12px; color: #666;">
                ${urlRecuperacion}
              </div>
              <div class="advertencia">
                <p style="margin: 0;"><strong>⚠️ Importante:</strong></p>
                <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                  <li>Este enlace solo puede usarse <strong>una vez</strong></li>
                  <li>Expira en <strong>10 minutos</strong></li>
                  <li>No compartas este enlace con nadie</li>
                </ul>
              </div>
            </div>
            <div class="pie">
              <p><strong>© 2025 SIGIREC</strong></p>
              <p>Sistema de Gestión Integral de Recaudación Comunitaria</p>
              <p style="color: #999;">Este es un correo automático, por favor no responder.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
Recuperación de Contraseña - SIGIREC

Hola ${nombreUsuario},

Recibimos una solicitud para restablecer tu contraseña.

Accede al siguiente enlace: ${urlRecuperacion}

⏰ Este enlace expirará en 10 minutos.

Si NO solicitaste este cambio, ignora este correo.

© 2025 SIGIREC - Este es un correo automático.
      `,
    };

    const info = await this.transportador.sendMail(opcionesCorreo);
    console.log('✅ Correo de recuperación enviado a:', email, info.messageId);
    return true;
  }

  /**
   * Enviar correo de confirmación de cambio de contraseña.
   * @param {string} email
   * @param {string} nombreUsuario
   */
  async enviarConfirmacionCambio(email, nombreUsuario) {
    try {
      const opcionesCorreo = {
        from: `"SIGIREC - Gestión Comunitaria" <${env.EMAIL_USER}>`,
        to: email,
        subject: '✅ Contraseña Cambiada Exitosamente - SIGIREC',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #10B981, #059669); color: white; padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
              <h1>✅ Contraseña Cambiada</h1>
            </div>
            <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e5e7eb;">
              <p style="font-size: 18px;">🎉</p>
              <h2 style="color: #10B981;">¡Contraseña actualizada exitosamente!</h2>
              <p>Hola <strong>${nombreUsuario}</strong>,</p>
              <p>Tu contraseña ha sido cambiada correctamente. Ya puedes iniciar sesión con tu nueva contraseña.</p>
              <div style="background-color: #FEF3C7; border-left: 4px solid #F59E0B; padding: 15px; margin: 20px 0; border-radius: 5px;">
                <p style="margin: 0;"><strong>⚠️ Si NO fuiste tú:</strong></p>
                <p style="margin: 10px 0 0 0;">Contacta inmediatamente al administrador del sistema.</p>
              </div>
            </div>
          </div>
        `,
      };

      await this.transportador.sendMail(opcionesCorreo);
      console.log('✅ Correo de confirmación enviado a:', email);
      return true;
    } catch (error) {
      console.error('⚠️ No se pudo enviar correo de confirmación:', error.message);
      return false;
    }
  }
}

export default new ServicioEmail();
