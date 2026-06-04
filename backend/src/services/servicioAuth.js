// =============================================================================
// Servicio de Autenticación - SIGIREC
// =============================================================================

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import env from '../config/env.js';
import servicioParametros from './servicioParametros.js';

async function getMaxIntentos() { return servicioParametros.obtenerNumero('login.max_intentos', 5); }
async function getTiempoBloqueoMs() {
  const minutos = await servicioParametros.obtenerNumero('login.minutos_bloqueo', 15);
  return minutos * 60 * 1000;
}

const servicioAuth = {
  /**
   * Iniciar sesión de un usuario.
   * Verifica bloqueo, contraseña, genera JWT y resetea intentos.
   * @param {string} nombreUsuario
   * @param {string} contrasena
   * @returns {Promise<{token: string, usuario: object}>}
   */
  async login(nombreUsuario, contrasena) {
    // Buscar usuario con sus relaciones
    const usuario = await prisma.usuario.findUnique({
      where: { nombre_usuario: nombreUsuario },
      include: {
        comunero: { include: { sector: true } },
        usuarios_roles: { include: { rol: true } },
        directivas: {
          where: { activo: true },
          take: 1,
          select: { cargo: true },
        },
      },
    });

    if (!usuario) {
      throw new Error('CREDENCIALES_INCORRECTAS:0');
    }

    // Verificar si la cuenta está bloqueada
    if (usuario.bloqueado_hasta) {
      const ahora = new Date();
      if (ahora < usuario.bloqueado_hasta) {
        const minutosRestantes = Math.ceil(
          (usuario.bloqueado_hasta - ahora) / (1000 * 60)
        );
        throw new Error(
          `CUENTA_BLOQUEADA:${minutosRestantes}:${usuario.bloqueado_hasta.toISOString()}`
        );
      }
      // Bloqueo expirado: resetear
      await prisma.usuario.update({
        where: { id_usuario: usuario.id_usuario },
        data: { intentos_fallidos: 0, bloqueado_hasta: null },
      });
    }

    // Verificar que el usuario esté activo
    if (usuario.estado !== 'activo') {
      throw new Error('USUARIO_INACTIVO');
    }

    const MAX_INTENTOS = await getMaxIntentos();
    const TIEMPO_BLOQUEO_MS = await getTiempoBloqueoMs();

    // Verificar contraseña
    const contrasenaValida = await bcrypt.compare(
      contrasena,
      usuario.contrasena_hash
    );

    if (!contrasenaValida) {
      const resultado = await this.registrarIntentoFallido(
        usuario.id_usuario,
        nombreUsuario,
        MAX_INTENTOS,
        TIEMPO_BLOQUEO_MS
      );
      if (resultado.bloqueado) {
        const minutosRestantes = Math.ceil(
          (resultado.bloqueadoHasta - new Date()) / (1000 * 60)
        );
        throw new Error(
          `CUENTA_BLOQUEADA:${minutosRestantes}:${resultado.bloqueadoHasta.toISOString()}`
        );
      }
      const intentosRestantes = MAX_INTENTOS - resultado.intentosFallidos;
      throw new Error(`CREDENCIALES_INCORRECTAS:${intentosRestantes}`);
    }

    // Login exitoso: resetear intentos fallidos
    if (usuario.intentos_fallidos > 0) {
      await prisma.usuario.update({
        where: { id_usuario: usuario.id_usuario },
        data: { intentos_fallidos: 0, bloqueado_hasta: null },
      });
    }

    // Actualizar último inicio de sesión
    await prisma.usuario.update({
      where: { id_usuario: usuario.id_usuario },
      data: { ultimo_inicio_sesion: new Date() },
    });

    // Construir payload del JWT (siempre en minúsculas para evitar errores de casing)
    const rolesActivos = usuario.usuarios_roles
      .filter((ur) => ur.activo)
      .map((ur) => ur.rol.nombre_rol.toLowerCase());

    const cargoActivo = usuario.directivas?.length > 0 ? usuario.directivas[0].cargo.toLowerCase() : null;

    const payloadToken = {
      id_usuario: usuario.id_usuario,
      nombre_usuario: usuario.nombre_usuario,
      roles: rolesActivos,
      cargo: cargoActivo,
    };

    if (usuario.comunero) {
      payloadToken.id_comunero = usuario.comunero.id_comunero;
      payloadToken.id_sector = usuario.comunero.id_sector;
    }

    const token = jwt.sign(payloadToken, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN,
    });

    // Preparar respuesta del usuario (sin contraseña)
    const { contrasena_hash: _, directivas: _d, ...usuarioSinContrasena } = usuario;

    const respuestaUsuario = {
      ...usuarioSinContrasena,
      nombres: usuario.comunero?.nombres,
      apellidos: usuario.comunero?.apellidos,
      cargo: cargoActivo, // ya en minúsculas
      roles: usuario.usuarios_roles
        .filter((ur) => ur.activo)
        .map((ur) => ({
          id_rol: ur.rol.id_rol,
          nombre_rol: ur.rol.nombre_rol,
          descripcion: ur.rol.descripcion,
        })),
    };

    // Incluir id_sector si tiene comunero
    if (usuario.comunero?.id_sector) {
      respuestaUsuario.id_sector = usuario.comunero.id_sector;
    }

    return { token, usuario: respuestaUsuario };
  },

  /**
   * Verificar un token JWT y retornar los datos decodificados.
   * @param {string} token
   * @returns {Promise<object>}
   */
  async verificarToken(token) {
    const decodificado = jwt.verify(token, env.JWT_SECRET);

    // Verificar que el usuario siga activo
    const usuario = await prisma.usuario.findUnique({
      where: { id_usuario: decodificado.id_usuario },
      include: {
        usuarios_roles: { include: { rol: true } },
        directivas: {
          where: { activo: true },
          take: 1,
          select: { cargo: true },
        },
      },
    });

    if (!usuario || usuario.estado !== 'activo') {
      throw new Error('Token inválido o usuario inactivo.');
    }

    const cargoActivo = usuario.directivas?.length > 0 ? usuario.directivas[0].cargo.toLowerCase() : null;

    return {
      ...decodificado,
      roles: usuario.usuarios_roles
        .filter((ur) => ur.activo)
        .map((ur) => ur.rol.nombre_rol.toLowerCase()),
      cargo: cargoActivo,
    };
  },

  /**
   * Registrar un intento fallido de login.
   * Si alcanza el máximo, bloquea la cuenta por 1 hora.
   * @param {number} idUsuario
   * @param {string} nombreUsuario
   * @returns {Promise<{bloqueado: boolean, intentosFallidos: number, bloqueadoHasta?: Date}>}
   */
  async registrarIntentoFallido(idUsuario, nombreUsuario, MAX_INTENTOS = 5, TIEMPO_BLOQUEO_MS = 15 * 60 * 1000) {
    const usuario = await prisma.usuario.findUnique({
      where: { id_usuario: idUsuario },
      select: { intentos_fallidos: true },
    });

    const nuevosIntentos = (usuario.intentos_fallidos || 0) + 1;
    const ahora = new Date();

    if (nuevosIntentos >= MAX_INTENTOS) {
      const bloqueadoHasta = new Date(ahora.getTime() + TIEMPO_BLOQUEO_MS);

      await prisma.usuario.update({
        where: { id_usuario: idUsuario },
        data: { intentos_fallidos: nuevosIntentos, bloqueado_hasta: bloqueadoHasta },
      });

      console.log(`🔒 Cuenta bloqueada: ${nombreUsuario} hasta ${bloqueadoHasta.toLocaleString('es-EC')}`);

      return { bloqueado: true, intentosFallidos: nuevosIntentos, bloqueadoHasta };
    }

    await prisma.usuario.update({
      where: { id_usuario: idUsuario },
      data: { intentos_fallidos: nuevosIntentos },
    });

    console.log(`⚠️ Intento fallido ${nuevosIntentos}/${MAX_INTENTOS} para: ${nombreUsuario}`);

    return { bloqueado: false, intentosFallidos: nuevosIntentos };
  },

  /**
   * Hash de contraseña con bcrypt.
   * @param {string} contrasena
   * @returns {Promise<string>}
   */
  async hashContrasena(contrasena) {
    const sal = await bcrypt.genSalt(10);
    return bcrypt.hash(contrasena, sal);
  },
};

export default servicioAuth;
