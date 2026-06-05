import prisma from '../utils/prisma.js';

// Normaliza un texto: quita tildes, convierte a minúsculas, elimina diacríticos
function normalizar(texto) {
  if (!texto) return '';
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // elimina diacríticos (tildes, etc.)
    .toLowerCase()
    .trim();
}

const servicioComuneros = {
  async listarComuneros(filtros = {}) {
    const { estado, id_sector, busqueda } = filtros;
    const where = {};

    // Estados válidos del comunero
    const estadosValidos = ['activo', 'jubilado', 'ausente', 'inactivo', 'fallecido'];
    if (estado && estadosValidos.includes(estado)) {
      where.estado = estado;
    }
    if (id_sector) {
      where.id_sector = parseInt(id_sector);
    }

    // Primera capa: búsqueda parcial en BD (case-insensitive, sin tildes)
    // Usamos el término normalizado para ampliar resultados; el filtrado exacto
    // se hace en memoria para manejar variantes con/sin tilde correctamente.
    const terminoBusqueda = busqueda?.trim();
    if (terminoBusqueda) {
      // Estrategia: buscar sin acentos en la BD simplificando el término
      // + filtrado en memoria que maneja ambos lados normalizados
      const terminoNorm = normalizar(terminoBusqueda);
      where.OR = [
        { nombres: { contains: terminoBusqueda, mode: 'insensitive' } },
        { apellidos: { contains: terminoBusqueda, mode: 'insensitive' } },
        { cedula: { contains: terminoBusqueda, mode: 'insensitive' } },
        // También buscar por el término normalizado (sin tildes) para capturar
        // búsquedas donde el usuario escribe sin tildes y el dato tiene tildes
        ...(terminoNorm !== terminoBusqueda.toLowerCase() ? [
          { nombres: { contains: terminoNorm, mode: 'insensitive' } },
          { apellidos: { contains: terminoNorm, mode: 'insensitive' } },
        ] : []),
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

    // Segunda capa: filtrado en memoria con normalización de tildes completa
    // Esto asegura que "jose" encuentre "José" y viceversa
    let resultado = comuneros;
    if (terminoBusqueda) {
      const busqNorm = normalizar(terminoBusqueda);
      resultado = comuneros.filter((c) =>
        normalizar(c.nombres).includes(busqNorm) ||
        normalizar(c.apellidos).includes(busqNorm) ||
        normalizar(c.cedula).includes(busqNorm) ||
        normalizar(`${c.nombres} ${c.apellidos}`).includes(busqNorm)
      );
    }

    return resultado.map((c) => ({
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
    const estadosValidos = ['activo', 'jubilado', 'ausente', 'inactivo', 'fallecido'];
    if (!estadosValidos.includes(estado)) {
      throw new Error(`Estado inválido. Debe ser uno de: ${estadosValidos.join(', ')}`);
    }

    const comunero = await prisma.comunero.findUnique({
      where: { id_comunero: parseInt(id) },
      include: {
        usuario: true,
        t_multas: { where: { estado: 'pendiente' }, take: 1 },
        registros_aporte: { where: { estado: 'pendiente' }, take: 1 },
      },
    });

    if (!comunero) throw new Error('Comunero no encontrado');
    if (comunero.estado === estado) throw new Error(`El comunero ya está en estado ${estado}`);

    // El estado 'fallecido' es irreversible
    if (comunero.estado === 'fallecido') {
      throw new Error('No se puede modificar el estado de un comunero registrado como fallecido');
    }

    // Verificar pendientes y construir advertencia
    const tienePendientes =
      comunero.t_multas.length > 0 || comunero.registros_aporte.length > 0;
    const advertencia = tienePendientes
      ? 'El comunero tiene aportes o multas pendientes. Revise su situación financiera.'
      : null;

    // Calcular nuevo estado para el usuario: solo activo/inactivo
    const estadoUsuario = estado === 'activo' ? 'activo' : 'inactivo';

    const actualizado = await prisma.comunero.update({
      where: { id_comunero: parseInt(id) },
      data: { estado },
      include: { sector: true },
    });

    // Sincronizar estado del usuario asociado
    if (comunero.usuario) {
      await prisma.usuario.update({
        where: { id_usuario: comunero.usuario.id_usuario },
        data: { estado: estadoUsuario },
      });
    }

    return { ...actualizado, advertencia };
  },

  async eliminarComunero(id) {
    const comunero = await prisma.comunero.findUnique({
      where: { id_comunero: parseInt(id) },
      include: {
        usuario: true,
        // FIX: el campo correcto en Prisma es t_multas (no 'deudas')
        t_multas: { where: { estado: 'pendiente' }, take: 1 },
        registros_aporte: { where: { estado: 'pendiente' }, take: 1 },
      },
    });

    if (!comunero) throw new Error('Comunero no encontrado');

    // Bloquear eliminación si hay aportes o multas pendientes
    if (comunero.registros_aporte.length > 0) {
      throw new Error('No se puede eliminar el comunero porque tiene aportes pendientes de pago. Primero resuelva las deudas o inactívelo.');
    }
    if (comunero.t_multas.length > 0) {
      throw new Error('No se puede eliminar el comunero porque tiene multas pendientes de pago. Primero resuelva las multas o inactívelo.');
    }

    // Verificar si tiene registros históricos (aportes o multas pagados)
    const tieneHistorial = await prisma.comunero.findUnique({
      where: { id_comunero: parseInt(id) },
      include: {
        t_multas: { take: 1 },
        registros_aporte: { take: 1 },
      },
    });

    if (tieneHistorial && (tieneHistorial.t_multas.length > 0 || tieneHistorial.registros_aporte.length > 0)) {
      throw new Error('No se puede eliminar el comunero porque tiene historial de registros asociados. Considere marcarlo como inactivo o fallecido.');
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
