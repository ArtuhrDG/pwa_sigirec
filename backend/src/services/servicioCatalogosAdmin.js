import prisma from '../utils/prisma.js';

const TABLAS = {
  sectores: {
    model: prisma.sector,
    idField: 'id_sector',
    orderBy: { nombre_sector: 'asc' },
  },
  roles: {
    model: prisma.rol,
    idField: 'id_rol',
    orderBy: { nombre_rol: 'asc' },
  },
  tiposMovimiento: {
    model: prisma.tipoMovimiento,
    idField: 'id_tipo_movimiento',
    orderBy: { nombre_tipo_movimiento: 'asc' },
  },
  tiposAporte: {
    model: prisma.tipoAporte,
    idField: 'id_tipo_aporte',
    orderBy: { nombre_tipo_aporte: 'asc' },
  },
  tiposMulta: {
    model: prisma.t_tipos_multa,
    idField: 'id_tipo_multa',
    orderBy: { nombre_tipo_multa: 'asc' },
  },
};

const servicioCatalogosAdmin = {
  async listar(tabla) {
    const cfg = TABLAS[tabla];
    if (!cfg) throw new Error(`Tabla desconocida: ${tabla}`);
    return cfg.model.findMany({ orderBy: cfg.orderBy });
  },

  async crear(tabla, datos) {
    const cfg = TABLAS[tabla];
    if (!cfg) throw new Error(`Tabla desconocida: ${tabla}`);
    return cfg.model.create({ data: datos });
  },

  async actualizar(tabla, id, datos) {
    const cfg = TABLAS[tabla];
    if (!cfg) throw new Error(`Tabla desconocida: ${tabla}`);
    const registro = await cfg.model.findUnique({ where: { [cfg.idField]: parseInt(id) } });
    if (!registro) throw new Error('Registro no encontrado');
    return cfg.model.update({ where: { [cfg.idField]: parseInt(id) }, data: datos });
  },

  async eliminar(tabla, id) {
    const cfg = TABLAS[tabla];
    if (!cfg) throw new Error(`Tabla desconocida: ${tabla}`);
    const registro = await cfg.model.findUnique({ where: { [cfg.idField]: parseInt(id) } });
    if (!registro) throw new Error('Registro no encontrado');
    await cfg.model.delete({ where: { [cfg.idField]: parseInt(id) } });
    return { mensaje: 'Registro eliminado exitosamente' };
  },
};

export default servicioCatalogosAdmin;
