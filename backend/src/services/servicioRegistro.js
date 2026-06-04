// =============================================================================
// Servicio de Registro - SIGIREC
// =============================================================================

import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma.js';

const servicioRegistro = {
  /**
   * Verificar si una cédula pertenece a un comunero registrado y activo.
   * @param {string} cedula
   * @returns {Promise<{existe: boolean, comunero?: object, mensaje?: string}>}
   */
  async verificarComunero(cedula) {
    const comunero = await prisma.comunero.findUnique({
      where: { cedula },
      select: {
        id_comunero: true,
        cedula: true,
        nombres: true,
        apellidos: true,
        estado: true,
        correo_electronico: true,
        usuario: { select: { id_usuario: true, nombre_usuario: true } },
      },
    });

    if (!comunero) {
      return {
        existe: false,
        mensaje:
          'No se encontró un comunero con esta cédula. Si eres nuevo, contacta al presidente para que te registre en el sistema.',
      };
    }

    if (comunero.estado !== 'activo') {
      return {
        existe: false,
        mensaje:
          'El comunero existe pero está inactivo. Contacte al administrador.',
      };
    }

    if (comunero.usuario) {
      return {
        existe: false,
        mensaje: 'Esta cédula ya tiene un usuario registrado en el sistema.',
      };
    }

    return {
      existe: true,
      comunero: {
        id_comunero: comunero.id_comunero,
        cedula: comunero.cedula,
        nombres: comunero.nombres,
        apellidos: comunero.apellidos,
        correo_electronico: comunero.correo_electronico,
      },
    };
  },

  /**
   * Registrar un nuevo usuario asociado a un comunero.
   * Crea el usuario y le asigna el rol "Comunero" en una transacción.
   * @param {object} datos - { cedula, nombreUsuario, contrasena, email }
   * @returns {Promise<object>}
   */
  async registrarUsuario(datos) {
    const { cedula, nombreUsuario, contrasena } = datos;

    // Verificar que el comunero existe y no tiene usuario
    const verificacion = await this.verificarComunero(cedula);
    if (!verificacion.existe) {
      throw new Error(verificacion.mensaje);
    }

    // Validar que usuario y contraseña no sean iguales
    if (nombreUsuario.toLowerCase() === contrasena.toLowerCase()) {
      throw new Error('La contraseña no puede ser igual al nombre de usuario');
    }

    // Verificar que el nombre de usuario no esté en uso
    const usuarioExistente = await prisma.usuario.findUnique({
      where: { nombre_usuario: nombreUsuario },
    });

    if (usuarioExistente) {
      throw new Error(
        'El nombre de usuario ya está en uso. Por favor, elige otro.'
      );
    }

    // Hash de la contraseña
    const sal = await bcrypt.genSalt(10);
    const contrasenaHash = await bcrypt.hash(contrasena, sal);

    // Buscar el rol "comunero" (búsqueda insensible a mayúsculas)
    const rolComunero = await prisma.rol.findFirst({
      where: { nombre_rol: { equals: 'comunero', mode: 'insensitive' } },
    });

    if (!rolComunero) {
      throw new Error(
        'Error de configuración: No se encontró el rol Comunero en el sistema.'
      );
    }

    // Transacción: crear usuario + asignar rol
    const nuevoUsuario = await prisma.$transaction(async (tx) => {
      const usuario = await tx.usuario.create({
        data: {
          nombre_usuario: nombreUsuario,
          contrasena_hash: contrasenaHash,
          estado: 'activo',
          id_comunero: verificacion.comunero.id_comunero,
        },
        include: {
          comunero: {
            select: { cedula: true, nombres: true, apellidos: true },
          },
        },
      });

      await tx.usuarioRol.create({
        data: {
          id_usuario: usuario.id_usuario,
          id_rol: rolComunero.id_rol,
        },
      });

      return usuario;
    });

    console.log(
      `✅ Usuario ${nuevoUsuario.nombre_usuario} creado con rol Comunero`
    );

    return {
      id_usuario: nuevoUsuario.id_usuario,
      nombre_usuario: nuevoUsuario.nombre_usuario,
      rol: 'Comunero',
      comunero: {
        nombres: nuevoUsuario.comunero.nombres,
        apellidos: nuevoUsuario.comunero.apellidos,
        cedula: nuevoUsuario.comunero.cedula,
      },
    };
  },
};

export default servicioRegistro;
