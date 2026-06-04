import { Router } from 'express';
import auth from '../middlewares/auth.js';
import servicioParametros from '../services/servicioParametros.js';

const router = Router();

router.get('/', auth, async (req, res) => {
  try {
    const datos = await servicioParametros.listar();
    res.json({ ok: true, datos });
  } catch (e) {
    res.status(500).json({ ok: false, mensaje: 'Error al listar parámetros' });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    if (!req.usuario?.roles?.includes('administrador')) {
      return res.status(403).json({ ok: false, mensaje: 'Solo administradores' });
    }
    const { valor } = req.body;
    if (!valor) {
      return res.status(400).json({ ok: false, mensaje: 'El valor es requerido' });
    }
    const actualizado = await servicioParametros.actualizar(req.params.id, valor);
    res.json({ ok: true, datos: actualizado, mensaje: 'Parámetro actualizado' });
  } catch (e) {
    res.status(500).json({ ok: false, mensaje: 'Error al actualizar parámetro' });
  }
});

export default router;
