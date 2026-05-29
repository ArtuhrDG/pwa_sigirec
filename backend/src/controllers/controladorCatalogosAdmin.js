import servicioCatalogosAdmin from '../services/servicioCatalogosAdmin.js';

const controladorCatalogosAdmin = {
  async listar(req, res) {
    try {
      const { tabla } = req.params;
      const datos = await servicioCatalogosAdmin.listar(tabla);
      res.json({ ok: true, datos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: error.message });
    }
  },

  async crear(req, res) {
    try {
      const { tabla } = req.params;
      const registro = await servicioCatalogosAdmin.crear(tabla, req.body);
      res.status(201).json({ ok: true, datos: registro, mensaje: 'Registro creado exitosamente' });
    } catch (error) {
      const codigo = error.message.includes('Tabla desconocida') ? 400 : 500;
      res.status(codigo).json({ ok: false, mensaje: error.message });
    }
  },

  async actualizar(req, res) {
    try {
      const { tabla, id } = req.params;
      const registro = await servicioCatalogosAdmin.actualizar(tabla, id, req.body);
      res.json({ ok: true, datos: registro, mensaje: 'Registro actualizado exitosamente' });
    } catch (error) {
      const codigo = error.message.includes('no encontrado') ? 404 : 500;
      res.status(codigo).json({ ok: false, mensaje: error.message });
    }
  },

  async eliminar(req, res) {
    try {
      const { tabla, id } = req.params;
      const resultado = await servicioCatalogosAdmin.eliminar(tabla, id);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      const codigo = error.message.includes('no encontrado') ? 404 : 500;
      res.status(codigo).json({ ok: false, mensaje: error.message });
    }
  },
};

export default controladorCatalogosAdmin;
