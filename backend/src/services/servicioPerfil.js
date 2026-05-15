import prisma from '../utils/prisma.js';

const servicioPerfil = {
  async obtenerPerfil(idComunero) {
    const comunero = await prisma.comunero.findUnique({
      where: { id_comunero: parseInt(idComunero) },
      include: { sector: true },
    });
    if (!comunero) throw new Error('Comunero no encontrado');
    return comunero;
  },

  async actualizarPerfil(idComunero, datos) {
    const { telefono, correo_electronico } = datos;

    const existente = await prisma.comunero.findUnique({ where: { id_comunero: parseInt(idComunero) } });
    if (!existente) throw new Error('Comunero no encontrado');

    if (correo_electronico && correo_electronico !== existente.correo_electronico) {
      const dup = await prisma.comunero.findFirst({
        where: { correo_electronico: correo_electronico.trim(), id_comunero: { not: parseInt(idComunero) } },
      });
      if (dup) throw new Error('Ese correo electrónico ya está en uso');
    }

    const data = {};
    if (telefono !== undefined) data.telefono = telefono?.trim() || null;
    if (correo_electronico !== undefined) data.correo_electronico = correo_electronico?.trim() || null;

    return prisma.comunero.update({
      where: { id_comunero: parseInt(idComunero) },
      data,
      include: { sector: true },
    });
  },
};

export default servicioPerfil;
