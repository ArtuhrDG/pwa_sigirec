-- Fix CHECK constraint on t_registros_aporte.tipo_contribucion
-- The app uses 'pago', 'deuda', 'exceptuado' instead of original 'dinero', 'material'
ALTER TABLE t_registros_aporte DROP CONSTRAINT IF EXISTS t_registros_aporte_tipo_contribucion_check;
ALTER TABLE t_registros_aporte ADD CONSTRAINT t_registros_aporte_tipo_contribucion_check
  CHECK (tipo_contribucion IN ('pago', 'deuda', 'exceptuado', 'dinero', 'material'));
