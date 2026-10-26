import { Router } from 'express';
import auth from '../middlewares/auth.js';
import servicioParametros from '../services/servicioParametros.js';

const router = Router();

// Reglas de validación por clave de parámetro de la base de datos
const REGLAS_VALIDACION = {
  // Parámetros de directiva y periodo
  'dia_inicio_cierre_periodo':       { tipo: 'entero', min: 1, max: 31,   label: 'El día de inicio de cierre' },
  'mes_inicio_cierre_periodo':       { tipo: 'entero', min: 1, max: 12,   label: 'El mes de inicio de cierre' },
  // Parámetros de autenticación
  'max_intentos_login':              { tipo: 'entero', min: 1, max: 20,   label: 'El número de intentos' },
  'tiempo_bloqueo_minutos':          { tipo: 'entero', min: 1, max: 1440, label: 'Los minutos de bloqueo' },
  // Parámetros de multas y notificaciones
  'dias_recordatorio_multa':         { tipo: 'entero', min: 1, max: 365,  label: 'Los días de recordatorio' },
  'multa_incumplimiento_directivo':   { tipo: 'decimal', min: 0, max: 9999, label: 'El valor de la multa' },
  'umbral_deudas':                   { tipo: 'entero', min: 1, max: 50,   label: 'El umbral de deudas' },
};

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
    if (valor === undefined || valor === null || String(valor).trim() === '') {
      return res.status(400).json({ ok: false, mensaje: 'El valor es requerido' });
    }

    const parametro = await servicioParametros.obtenerById(req.params.id);
    if (!parametro) {
      return res.status(404).json({ ok: false, mensaje: 'Parámetro no encontrado' });
    }

    const regla = REGLAS_VALIDACION[parametro.clave];
    if (regla) {
      const num = regla.tipo === 'decimal' ? parseFloat(valor) : parseInt(valor, 10);
      if (isNaN(num)) {
        return res.status(400).json({ ok: false, mensaje: `${regla.label} debe ser un número válido` });
      }
      if (num < regla.min) {
        return res.status(400).json({ ok: false, mensaje: `${regla.label} debe ser mayor o igual a ${regla.min}` });
      }
      if (num > regla.max) {
        return res.status(400).json({ ok: false, mensaje: `${regla.label} debe ser menor o igual a ${regla.max}` });
      }
    }

    const actualizado = await servicioParametros.actualizar(req.params.id, String(valor).trim());
    res.json({ ok: true, datos: actualizado, mensaje: 'Parámetro actualizado' });
  } catch (e) {
    res.status(500).json({ ok: false, mensaje: 'Error al actualizar parámetro' });
  }
});

export default router;
