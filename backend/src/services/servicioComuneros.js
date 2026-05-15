import prisma from '../utils/prisma.js';

const servicioComuneros = {
  async listarComuneros(filtros = {}) {
    const { estado, id_sector, busqueda } = filtros;
    const where = {};

    if (estado && ['activo', 'inactivo'].includes(estado)) {
      where.estado = estado;
    }
    if (id_sector) {
      where.id_sector = parseInt(id_sector);
    }
    if (busqueda && busqueda.trim()) {
      where.OR = [
        { nombres: { contains: busqueda.trim(), mode: 'insensitive' } },
        { apellidos: { contains: busqueda.trim(), mode: 'insensitive' } },
        { cedula: { contains: busqueda.trim(), mode: 'insensitive' } },
      ];
    }

    const comuneros = await prisma.comunero.findMany({
      where,
      include: {
        sector: true,
        usuario: {
          include: {
            usuarios_roles: {
              include: { rol: true },
              where: { activo: true },
            },
          },
        },
      },
      orderBy: [{ apellidos: 'asc' }, { nombres: 'asc' }],
    });

    return comuneros.map((c) => ({
      ...c,
      usuario: c.usuario
        ? {
            id_usuario: c.usuario.id_usuario,
            nombre_usuario: c.usuario.nombre_usuario,
            estado: c.usuario.estado,
            roles: c.usuario.usuarios_roles.map((ur) => ({
              id_rol: ur.rol.id_rol,
              nombre_rol: ur.rol.nombre_rol,
            })),
          }
        : null,
    }));
  },

  async obtenerComunero(id) {
    const comunero = await prisma.comunero.findUnique({
      where: { id_comunero: parseInt(id) },
      include: {
        sector: true,
        usuario: {
          include: {
            usuarios_roles: {
              include: { rol: true },
              where: { activo: true },
            },
          },
        },
      },
    });

    if (!comunero) throw new Error('Comunero no encontrado');

    return {
      ...comunero,
      usuario: comunero.usuario
        ? {
            id_usuario: comunero.usuario.id_usuario,
            nombre_usuario: comunero.usuario.nombre_usuario,
            estado: comunero.usuario.estado,
            roles: comunero.usuario.usuarios_roles.map((ur) => ({
              id_rol: ur.rol.id_rol,
              nombre_rol: ur.rol.nombre_rol,
            })),
          }
        : null,
    };
  },

  async crearComunero(datos) {
    const { cedula, nombres, apellidos, genero, telefono, correo_electronico, id_sector, cantidad_medidores, fecha_ingreso } = datos;

    if (!cedula || !nombres || !apellidos || !id_sector) {
      throw new Error('Cédula, nombres, apellidos y sector son obligatorios');
    }

    const existente = await prisma.comunero.findUnique({ where: { cedula: cedula.trim() } });
    if (existente) throw new Error('Ya existe un comunero con esa cédula');

    if (correo_electronico) {
      const correoExistente = await prisma.comunero.findFirst({
        where: { correo_electronico: correo_electronico.trim() },
      });
      if (correoExistente) throw new Error('Ya existe un comunero con ese correo electrónico');
    }

    const sector = await prisma.sector.findUnique({ where: { id_sector: parseInt(id_sector) } });
    if (!sector) throw new Error('El sector especificado no existe');

    return prisma.comunero.create({
      data: {
        cedula: cedula.trim(),
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        genero: genero || null,
        telefono: telefono?.trim() || null,
        correo_electronico: correo_electronico?.trim() || null,
        cantidad_medidores: cantidad_medidores ? parseInt(cantidad_medidores) : 1,
        id_sector: parseInt(id_sector),
        fecha_ingreso: fecha_ingreso ? new Date(fecha_ingreso) : new Date(),
        estado: 'activo',
      },
      include: { sector: true },
    });
  },

  async actualizarComunero(id, datos) {
    const existente = await prisma.comunero.findUnique({ where: { id_comunero: parseInt(id) } });
    if (!existente) throw new Error('Comunero no encontrado');

    const { cedula, nombres, apellidos, genero, telefono, correo_electronico, id_sector, cantidad_medidores } = datos;

    if (cedula && cedula !== existente.cedula) {
      const dup = await prisma.comunero.findFirst({
        where: { cedula: cedula.trim(), id_comunero: { not: parseInt(id) } },
      });
      if (dup) throw new Error('Ya existe otro comunero con esa cédula');
    }

    if (correo_electronico && correo_electronico !== existente.correo_electronico) {
      const dup = await prisma.comunero.findFirst({
        where: { correo_electronico: correo_electronico.trim(), id_comunero: { not: parseInt(id) } },
      });
      if (dup) throw new Error('Ya existe otro comunero con ese correo electrónico');
    }

    if (id_sector && parseInt(id_sector) !== existente.id_sector) {
      const sector = await prisma.sector.findUnique({ where: { id_sector: parseInt(id_sector) } });
      if (!sector) throw new Error('El sector especificado no existe');
    }

    const data = {};
    if (cedula !== undefined) data.cedula = cedula.trim();
    if (nombres !== undefined) data.nombres = nombres.trim();
    if (apellidos !== undefined) data.apellidos = apellidos.trim();
    if (genero !== undefined) data.genero = genero || null;
    if (telefono !== undefined) data.telefono = telefono?.trim() || null;
    if (correo_electronico !== undefined) data.correo_electronico = correo_electronico?.trim() || null;
    if (id_sector !== undefined) data.id_sector = parseInt(id_sector);
    if (cantidad_medidores !== undefined) data.cantidad_medidores = parseInt(cantidad_medidores);

    return prisma.comunero.update({
      where: { id_comunero: parseInt(id) },
      data,
      include: { sector: true },
    });
  },

  async cambiarEstado(id, estado) {
    if (!['activo', 'inactivo'].includes(estado)) {
      throw new Error('Estado inválido. Debe ser "activo" o "inactivo"');
    }

    const comunero = await prisma.comunero.findUnique({
      where: { id_comunero: parseInt(id) },
      include: { usuario: true },
    });

    if (!comunero) throw new Error('Comunero no encontrado');
    if (comunero.estado === estado) throw new Error(`El comunero ya está ${estado}`);

    const actualizado = await prisma.comunero.update({
      where: { id_comunero: parseInt(id) },
      data: { estado },
      include: { sector: true },
    });

    if (estado === 'inactivo' && comunero.usuario) {
      await prisma.usuario.update({
        where: { id_usuario: comunero.usuario.id_usuario },
        data: { estado: 'inactivo' },
      });
    }

    return actualizado;
  },

  async eliminarComunero(id) {
    const comunero = await prisma.comunero.findUnique({
      where: { id_comunero: parseInt(id) },
      include: {
        usuario: true,
        registros_aporte: { take: 1 },
        deudas: { take: 1 },
      },
    });

    if (!comunero) throw new Error('Comunero no encontrado');

    if (comunero.registros_aporte.length > 0 || comunero.deudas.length > 0) {
      throw new Error('No se puede eliminar el comunero porque tiene registros asociados. Considere inactivarlo.');
    }

    if (comunero.usuario) {
      await prisma.usuario.delete({ where: { id_usuario: comunero.usuario.id_usuario } });
    }

    await prisma.comunero.delete({ where: { id_comunero: parseInt(id) } });
    return { mensaje: 'Comunero eliminado exitosamente' };
  },

  async listarSectores() {
    return prisma.sector.findMany({ orderBy: { nombre_sector: 'asc' } });
  },

  async listarRoles() {
    return prisma.rol.findMany({ orderBy: { nombre_rol: 'asc' } });
  },
};

export default servicioComuneros;
