import servicioComuneros from '../services/servicioComuneros.js';

const controladorComuneros = {
  async listarComuneros(req, res) {
    try {
      const { estado, id_sector, busqueda } = req.query;
      const comuneros = await servicioComuneros.listarComuneros({ estado, id_sector, busqueda });
      res.json({ ok: true, datos: comuneros });
    } catch (error) {
      console.error('Error al listar comuneros:', error);
      res.status(500).json({ ok: false, mensaje: 'Error al obtener comuneros' });
    }
  },

  async obtenerComunero(req, res) {
    try {
      const comunero = await servicioComuneros.obtenerComunero(req.params.id);
      res.json({ ok: true, datos: comunero });
    } catch (error) {
      const status = error.message === 'Comunero no encontrado' ? 404 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async crearComunero(req, res) {
    try {
      const comunero = await servicioComuneros.crearComunero(req.body);
      res.status(201).json({ ok: true, mensaje: 'Comunero creado exitosamente', datos: comunero });
    } catch (error) {
      const status = error.message.includes('obligatorios') || error.message.includes('Ya existe') || error.message.includes('no existe') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async actualizarComunero(req, res) {
    try {
      const comunero = await servicioComuneros.actualizarComunero(req.params.id, req.body);
      res.json({ ok: true, mensaje: 'Comunero actualizado exitosamente', datos: comunero });
    } catch (error) {
      const status = error.message === 'Comunero no encontrado' ? 404 : error.message.includes('Ya existe') ? 400 : 500;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async cambiarEstado(req, res) {
    try {
      const { estado } = req.body;
      if (!estado) return res.status(400).json({ ok: false, mensaje: 'El estado es requerido' });

      const mensajes = {
        activo: 'Comunero activado exitosamente',
        jubilado: 'Comunero registrado como jubilado',
        ausente: 'Comunero registrado como ausente',
        inactivo: 'Comunero desactivado exitosamente',
        fallecido: 'Comunero registrado como fallecido',
      };

      const resultado = await servicioComuneros.cambiarEstado(req.params.id, estado);
      res.json({
        ok: true,
        mensaje: mensajes[estado] || `Estado actualizado a ${estado}`,
        advertencia: resultado.advertencia || null,
        datos: resultado,
      });
    } catch (error) {
      const status = error.message === 'Comunero no encontrado' ? 404 : 400;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async eliminarComunero(req, res) {
    try {
      const resultado = await servicioComuneros.eliminarComunero(req.params.id);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      const status = error.message === 'Comunero no encontrado' ? 404 : 409;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },

  async listarSectores(req, res) {
    try {
      const sectores = await servicioComuneros.listarSectores();
      res.json({ ok: true, datos: sectores });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener sectores' });
    }
  },

  async listarRoles(req, res) {
    try {
      const roles = await servicioComuneros.listarRoles();
      res.json({ ok: true, datos: roles });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener roles' });
    }
  },
};

export default controladorComuneros;
