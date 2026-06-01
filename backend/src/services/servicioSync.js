// =============================================================================
// Servicio de Sincronización por Lotes (Offline → Servidor)
// =============================================================================

import prisma from '../utils/prisma.js';

const servicioSync = {
  /**
   * Procesa un lote de operaciones offline dentro de una transacción.
   * Cada operación individual se maneja con try/catch para tolerancia parcial.
   * @param {Object} payload - Lote de operaciones
   * @param {number} idUsuario - ID del usuario autenticado
   * @returns {Object} Resultados detallados (exitosos, conflictos, fallidos)
   */
  async procesarLote(payload, idUsuario) {
    const {
      aportes_pagar = [],
      multas_crear = [],
      multas_pagar = [],
      movimientos_crear = [],
    } = payload;

    const exitosos = [];
    const conflictos = [];
    const fallidos = [];

    await prisma.$transaction(async (tx) => {
      // -----------------------------------------------------------------
      // 1. Procesar pagos de aportes
      // -----------------------------------------------------------------
      for (const item of aportes_pagar) {
        try {
          const registro = await tx.registroAporte.findUnique({
            where: {
              id_motivo_aporte_id_comunero: {
                id_motivo_aporte: parseInt(item.id_motivo_aporte),
                id_comunero: parseInt(item.id_comunero),
              },
            },
          });

          if (!registro) {
            conflictos.push({
              idempotency_key: item.idempotency_key,
              tipo: 'aporte_pago',
              razon: 'Registro de aporte no encontrado',
            });
            continue;
          }

          if (registro.estado !== 'pendiente') {
            conflictos.push({
              idempotency_key: item.idempotency_key,
              tipo: 'aporte_pago',
              razon: 'Ya fue registrado',
            });
            continue;
          }

          const actualizado = await tx.registroAporte.update({
            where: { id_registro_aporte: registro.id_registro_aporte },
            data: {
              estado: 'pagado',
              monto: item.monto ? parseFloat(item.monto) : null,
              tipo_contribucion: item.tipo_contribucion || 'dinero',
              metodo_pago: item.metodo_pago || 'efectivo',
              detalle: item.detalle?.trim() || null,
              registrado_por: idUsuario,
              fecha_registro: new Date(),
              origen: 'offline',
              fecha_sincronizacion: new Date(),
            },
          });

          exitosos.push({
            idempotency_key: item.idempotency_key,
            tipo: 'aporte_pago',
            id_servidor: actualizado.id_registro_aporte,
          });
        } catch (error) {
          fallidos.push({
            idempotency_key: item.idempotency_key,
            tipo: 'aporte_pago',
            error: error.message || 'Error al procesar pago de aporte',
          });
        }
      }

      // -----------------------------------------------------------------
      // 2. Procesar creación de multas
      // -----------------------------------------------------------------
      for (const item of multas_crear) {
        try {
          // Verificar que el comunero exista
          const comunero = await tx.comunero.findUnique({
            where: { id_comunero: parseInt(item.id_comunero) },
          });
          if (!comunero) {
            fallidos.push({
              idempotency_key: item.idempotency_key,
              tipo: 'multa_crear',
              error: 'Comunero no encontrado',
            });
            continue;
          }

          // Verificar restricción única [id_comunero, id_tipo_multa, fecha_multa]
          const fechaMulta = item.fecha_multa ? new Date(item.fecha_multa) : new Date();
          const existente = await tx.t_multas.findUnique({
            where: {
              id_comunero_id_tipo_multa_fecha_multa: {
                id_comunero: parseInt(item.id_comunero),
                id_tipo_multa: parseInt(item.id_tipo_multa),
                fecha_multa: fechaMulta,
              },
            },
          });

          if (existente) {
            conflictos.push({
              idempotency_key: item.idempotency_key,
              tipo: 'multa_crear',
              razon: 'Ya existe una multa para este comunero, tipo y fecha',
            });
            continue;
          }

          const multaCreada = await tx.t_multas.create({
            data: {
              id_tipo_multa: parseInt(item.id_tipo_multa),
              id_comunero: parseInt(item.id_comunero),
              monto: parseFloat(item.monto),
              motivo: item.motivo?.trim() || null,
              fecha_multa: fechaMulta,
              registrado_por: idUsuario,
            },
          });

          exitosos.push({
            idempotency_key: item.idempotency_key,
            tipo: 'multa_crear',
            id_servidor: multaCreada.id_multa,
          });
        } catch (error) {
          fallidos.push({
            idempotency_key: item.idempotency_key,
            tipo: 'multa_crear',
            error: error.message || 'Error al crear multa',
          });
        }
      }

      // -----------------------------------------------------------------
      // 3. Procesar pagos de multas
      // -----------------------------------------------------------------
      for (const item of multas_pagar) {
        try {
          const multa = await tx.t_multas.findUnique({
            where: { id_multa: parseInt(item.id_multa) },
          });

          if (!multa) {
            conflictos.push({
              idempotency_key: item.idempotency_key,
              tipo: 'multa_pago',
              razon: 'Multa no encontrada',
            });
            continue;
          }

          if (multa.estado === 'pagado') {
            conflictos.push({
              idempotency_key: item.idempotency_key,
              tipo: 'multa_pago',
              razon: 'La multa ya fue pagada',
            });
            continue;
          }

          const multaPagada = await tx.t_multas.update({
            where: { id_multa: parseInt(item.id_multa) },
            data: { estado: 'pagado' },
          });

          exitosos.push({
            idempotency_key: item.idempotency_key,
            tipo: 'multa_pago',
            id_servidor: multaPagada.id_multa,
          });
        } catch (error) {
          fallidos.push({
            idempotency_key: item.idempotency_key,
            tipo: 'multa_pago',
            error: error.message || 'Error al pagar multa',
          });
        }
      }

      // -----------------------------------------------------------------
      // 4. Procesar creación de movimientos
      // -----------------------------------------------------------------
      for (const item of movimientos_crear) {
        try {
          // Buscar o crear período de gestión activo para el año actual
          const anio = new Date().getFullYear();
          let periodo = await tx.periodoGestion.findFirst({
            where: { estado: 'activo' },
          });

          if (!periodo) {
            periodo = await tx.periodoGestion.create({
              data: {
                anio,
                fecha_inicio: new Date(anio, 0, 1),
                fecha_fin: new Date(anio, 11, 31),
                estado: 'activo',
              },
            });
          }

          const movimiento = await tx.movimiento.create({
            data: {
              id_tipo_movimiento: parseInt(item.id_tipo_movimiento),
              id_periodo_gestion: periodo.id_periodo_gestion,
              monto: parseFloat(item.monto),
              detalle: item.detalle?.trim() || null,
              fecha_movimiento: item.fecha_movimiento
                ? new Date(item.fecha_movimiento)
                : new Date(),
              estado: 'activo',
              origen: 'offline',
              fecha_sincronizacion: new Date(),
              registrado_por: idUsuario,
            },
          });

          exitosos.push({
            idempotency_key: item.idempotency_key,
            tipo: 'movimiento_crear',
            id_servidor: movimiento.id_movimiento,
          });
        } catch (error) {
          fallidos.push({
            idempotency_key: item.idempotency_key,
            tipo: 'movimiento_crear',
            error: error.message || 'Error al crear movimiento',
          });
        }
      }
    });

    return {
      exitosos,
      conflictos,
      fallidos,
    };
  },
};

export default servicioSync;
