-- Fix CHECK constraint on t_registros_aporte.tipo_contribucion
-- Según HU-009: el aporte se registra como 'pago', 'deuda' (no pago) o 'exceptuado'
-- Los valores originales 'dinero' y 'material' son obsoletos y no se utilizan en el código
ALTER TABLE t_registros_aporte DROP CONSTRAINT IF EXISTS t_registros_aporte_tipo_contribucion_check;
ALTER TABLE t_registros_aporte ADD CONSTRAINT t_registros_aporte_tipo_contribucion_check
  CHECK (tipo_contribucion IN ('pago', 'deuda', 'exceptuado'));
