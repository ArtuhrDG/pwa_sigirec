import servicioDirectiva from '../services/servicioDirectiva.js';

const controladorDirectiva = {
  async obtenerDirectiva(req, res) {
    try {
      const directiva = await servicioDirectiva.obtenerDirectivaActual();
      res.json({ ok: true, datos: directiva });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener directiva' });
    }
  },

  async listarCandidatosReemplazo(req, res) {
    try {
      const sectorId = req.query.id_sector || null;
      // incluir_directivos=true en cierre de periodo: directivos salientes pueden ser reelegidos
      const incluirDirectivos = req.query.incluir_directivos === 'true';
      const candidatos = await servicioDirectiva.listarCandidatosReemplazo(sectorId, incluirDirectivos);
      res.json({ ok: true, datos: candidatos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener candidatos' });
    }
  },

  async reemplazarMiembro(req, res) {
    try {
      const { id_directiva, id_usuario, motivo } = req.body;
      if (!id_directiva || !id_usuario) return res.status(400).json({ ok: false, mensaje: 'Datos incompletos' });
      if (!motivo) return res.status(400).json({ ok: false, mensaje: 'Debe seleccionar un motivo de salida' });
      const resultado = await servicioDirectiva.reemplazarMiembro(id_directiva, id_usuario, motivo, req.usuario?.id_usuario);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      res.status(400).json({ ok: false, mensaje: error.message });
    }
  },

  async asignarRoles(req, res) {
    try {
      const { cargos } = req.body;
      if (!cargos || !cargos.length) return res.status(400).json({ ok: false, mensaje: 'Debe proporcionar al menos un cargo' });
      const resultado = await servicioDirectiva.asignarRoles(cargos, req.usuario?.id_usuario);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      res.status(400).json({ ok: false, mensaje: error.message });
    }
  },

  async cerrarPeriodoAdministrativo(req, res) {
    try {
      const { cargos, fecha_inicio, fecha_fin } = req.body;
      if (!cargos || !cargos.length) return res.status(400).json({ ok: false, mensaje: 'Debe proporcionar los nuevos cargos' });
      const resultado = await servicioDirectiva.cerrarPeriodoAdministrativo(cargos, req.usuario?.id_usuario, fecha_inicio, fecha_fin);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      res.status(400).json({ ok: false, mensaje: error.message });
    }
  },

  async cerrarPeriodo(req, res) {
    try {
      const resultado = await servicioDirectiva.cerrarPeriodo(req.usuario?.id_usuario);
      res.json({ ok: true, ...resultado });
    } catch (error) {
      res.status(400).json({ ok: false, mensaje: error.message });
    }
  },

  async listarHistorial(req, res) {
    try {
      const periodos = await servicioDirectiva.listarHistorialPeriodos();
      res.json({ ok: true, datos: periodos });
    } catch (error) {
      res.status(500).json({ ok: false, mensaje: 'Error al obtener historial' });
    }
  },
};

export default controladorDirectiva;
