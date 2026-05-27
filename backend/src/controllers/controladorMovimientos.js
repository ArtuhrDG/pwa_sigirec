import servicioMovimientos from '../services/servicioMovimientos.js';

const controladorMovimientos = {
  async listarTipos(req, res) {
    try {
      const tipos = await servicioMovimientos.listarTipos(req.query.naturaleza);
      res.json({ ok: true, datos: tipos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener tipos de movimiento' });
    }
  },

  async listarMovimientos(req, res) {
    try {
      const movimientos = await servicioMovimientos.listarMovimientos(req.query);
      res.json({ ok: true, datos: movimientos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener movimientos' });
    }
  },

  async obtenerResumen(req, res) {
    try {
      const resumen = await servicioMovimientos.obtenerResumen(req.query);
      res.json({ ok: true, datos: resumen });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener resumen' });
    }
  },

  async obtenerMovimiento(req, res) {
    try {
      const mov = await servicioMovimientos.obtenerMovimiento(req.params.id);
      res.json({ ok: true, datos: mov });
    } catch (error) {
      res.status(error.message === 'Movimiento no encontrado' ? 404 : 500).json({ ok: false, mensaje: error.message });
    }
  },

  async crearMovimiento(req, res) {
    try {
      const mov = await servicioMovimientos.crearMovimiento(req.body, req.usuario?.id_usuario);
      res.status(201).json({ ok: true, mensaje: 'Movimiento registrado exitosamente', datos: mov });
    } catch (error) {
      const status = error.message.includes('obligatorios') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async actualizarMovimiento(req, res) {
    try {
      const mov = await servicioMovimientos.actualizarMovimiento(req.params.id, req.body);
      res.json({ ok: true, mensaje: 'Movimiento actualizado exitosamente', datos: mov });
    } catch (error) {
      const status = error.message.includes('no encontrado') ? 404 : error.message.includes('registros asociados') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async eliminarMovimiento(req, res) {
    try {
      await servicioMovimientos.eliminarMovimiento(req.params.id);
      res.json({ ok: true, mensaje: 'Movimiento eliminado exitosamente' });
    } catch (error) {
      const status = error.message.includes('no encontrado') ? 404 : 400;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },
};

export default controladorMovimientos;
