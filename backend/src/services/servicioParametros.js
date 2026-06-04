import prisma from '../utils/prisma.js';

const servicioParametros = {
  async listar() {
    return prisma.t_parametros_sistema.findMany({ orderBy: { clave: 'asc' } });
  },

  async obtener(clave) {
    return prisma.t_parametros_sistema.findUnique({ where: { clave } });
  },

  async actualizar(id, valor) {
    return prisma.t_parametros_sistema.update({
      where: { id_parametro: parseInt(id) },
      data: { valor, fecha_actualizacion: new Date() },
    });
  },

  async obtenerNumero(clave, defecto) {
    try {
      const p = await prisma.t_parametros_sistema.findUnique({ where: { clave } });
      return p ? parseInt(p.valor, 10) : defecto;
    } catch {
      return defecto;
    }
  },
};

export default servicioParametros;
