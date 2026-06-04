import prisma from './prisma.js';

/**
 * Valida que una fecha esté dentro del año del periodo de gestión activo.
 * El objetivo es evitar registrar movimientos/multas en años equivocados
 * (ej. ingresar un registro del 2025 o 2027 cuando el periodo activo es 2026).
 *
 * @param {string|Date} fecha - Fecha a validar
 * @param {string} campo - Nombre del campo para el mensaje de error
 * @throws {Error} si la fecha no corresponde al año del periodo activo
 */
export async function validarFechaPeriodoActivo(fecha, campo = 'La fecha') {
  if (!fecha) return; // Si no se proporciona fecha, se usará la fecha actual (válida)

  const periodoActivo = await prisma.periodoGestion.findFirst({
    where: { estado: 'activo' },
    select: { anio: true, fecha_inicio: true, fecha_fin: true },
  });

  if (!periodoActivo) return; // Sin periodo activo no validamos (escenario inicial)

  const fechaIngresada = new Date(fecha);
  const anioIngresado = fechaIngresada.getFullYear();
  const anioActivo = periodoActivo.anio;

  if (anioIngresado !== anioActivo) {
    throw new Error(
      `${campo} debe pertenecer al periodo activo (año ${anioActivo}). ` +
      `Se ingresó una fecha del año ${anioIngresado}.`
    );
  }
}
