import prisma from '../utils/prisma.js';

const servicioParametros = {
  async listar() {
    return prisma.parametroSistema.findMany({ orderBy: { clave: 'asc' } });
  },

  async obtener(clave) {
    return prisma.parametroSistema.findUnique({ where: { clave } });
  },

  async obtenerById(id) {
    return prisma.parametroSistema.findUnique({ where: { id_parametro: parseInt(id) } });
  },

  async actualizar(id, valor) {
    return prisma.parametroSistema.update({
      where: { id_parametro: parseInt(id) },
      data: { valor, fecha_actualizacion: new Date() },
    });
  },

  async obtenerNumero(clave, defecto) {
    try {
      const p = await prisma.parametroSistema.findUnique({ where: { clave } });
      return p ? parseInt(p.valor, 10) : defecto;
    } catch {
      return defecto;
    }
  },
};

export default servicioParametros;
