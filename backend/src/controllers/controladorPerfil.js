import servicioPerfil from '../services/servicioPerfil.js';

const controladorPerfil = {
  async obtenerPerfil(req, res) {
    try {
      const idComunero = req.usuario.id_comunero;
      if (!idComunero) return res.status(400).json({ ok: false, mensaje: 'El usuario no tiene un comunero asociado' });
      const perfil = await servicioPerfil.obtenerPerfil(idComunero);
      res.json({ ok: true, datos: perfil });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: error.message });
    }
  },

  async actualizarPerfil(req, res) {
    try {
      const idComunero = req.usuario.id_comunero;
      if (!idComunero) return res.status(400).json({ ok: false, mensaje: 'El usuario no tiene un comunero asociado' });
      const perfil = await servicioPerfil.actualizarPerfil(idComunero, req.body);
      res.json({ ok: true, mensaje: 'Perfil actualizado exitosamente', datos: perfil });
    } catch (error) {
      const status = error.message === 'Comunero no encontrado' ? 404 : 400;
      res.status(status).json({ ok: false, mensaje: error.message });
    }
  },
};

export default controladorPerfil;
