import cron from 'node-cron';
import prisma from '../utils/prisma.js';
import servicioNotificaciones from '../services/servicioNotificaciones.js';

const INTERVALO_DEFAULT = 3;
const UMBRAL_DEFAULT = 3;

async function leerParametro(clave, defecto) {
  try {
    const p = await prisma.t_parametros_sistema.findUnique({ where: { clave } });
    return p ? parseInt(p.valor, 10) : defecto;
  } catch {
    return defecto;
  }
}

async function notificarPendientes() {
  try {
    const comunerosConDeudas = await prisma.comunero.findMany({
      where: { estado: 'activo' },
      include: {
        registros_aporte: { where: { estado: 'pendiente' }, select: { id_registro_aporte: true } },
        t_multas: { where: { estado: 'pendiente' }, select: { id_multa: true } },
        usuario: { select: { id_usuario: true } },
      },
    });

    for (const comunero of comunerosConDeudas) {
      if (!comunero.usuario) continue;
      const totalPendientes = comunero.registros_aporte.length + comunero.t_multas.length;
      if (totalPendientes === 0) continue;

      await servicioNotificaciones.crearYNotificar({
        id_usuario: comunero.usuario.id_usuario,
        titulo: 'Recordatorio de pagos pendientes',
        mensaje: `Tienes ${totalPendientes} pago${totalPendientes !== 1 ? 's' : ''} pendiente${totalPendientes !== 1 ? 's' : ''} (${comunero.registros_aporte.length} aporte${comunero.registros_aporte.length !== 1 ? 's' : ''}, ${comunero.t_multas.length} multa${comunero.t_multas.length !== 1 ? 's' : ''}).`,
        url: '/dashboard',
      });
    }

    console.log(`[Notificaciones] Recordatorio enviado a ${comunerosConDeudas.filter((c) => c.usuario && (c.registros_aporte.length + c.t_multas.length) > 0).length} comuneros`);
  } catch (error) {
    console.error('[Notificaciones] Error en recordatorio periódico:', error.message);
  }
}

async function notificarUmbralDeudas() {
  try {
    const umbral = await leerParametro('notif.umbral_deudas', UMBRAL_DEFAULT);

    const comunerosConDeudas = await prisma.comunero.findMany({
      where: { estado: 'activo' },
      include: {
        registros_aporte: { where: { estado: 'pendiente' }, select: { id_registro_aporte: true } },
        t_multas: { where: { estado: 'pendiente' }, select: { id_multa: true } },
        usuario: { select: { id_usuario: true } },
      },
    });

    for (const comunero of comunerosConDeudas) {
      if (!comunero.usuario) continue;
      const totalPendientes = comunero.registros_aporte.length + comunero.t_multas.length;
      if (totalPendientes < umbral) continue;

      const notifReciente = await prisma.notificacion.findFirst({
        where: {
          id_usuario: comunero.usuario.id_usuario,
          titulo: { contains: 'Acumulas' },
          fecha_envio: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      });
      if (notifReciente) continue;

      await servicioNotificaciones.crearYNotificar({
        id_usuario: comunero.usuario.id_usuario,
        titulo: `Acumulas ${totalPendientes} pagos pendientes`,
        mensaje: `Tienes ${totalPendientes} pagos sin realizar. Te recomendamos ponerte al día para evitar acumulación.`,
        url: '/dashboard',
      });
    }

    console.log(`[Notificaciones] Umbral evaluado: ${umbral} deudas`);
  } catch (error) {
    console.error('[Notificaciones] Error en umbral de deudas:', error.message);
  }
}

export function iniciarTrabajos() {
  // Trimestral: 1 de enero, abril, julio, octubre a las 8:00
  cron.schedule('0 8 1 1,4,7,10 *', () => {
    console.log('[Cron] Iniciando notificación trimestral de pagos pendientes');
    notificarPendientes();
  });

  // Diario a las 9:00 — umbral de deudas
  cron.schedule('0 9 * * *', () => {
    console.log('[Cron] Verificando umbral de deudas');
    notificarUmbralDeudas();
  });

  console.log('✅ Trabajos programados iniciados');
}
