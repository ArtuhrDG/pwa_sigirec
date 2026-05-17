-- Drop columns that are no longer used:
--   permite_materiales  → derived from es_voluntario
--   genera_deuda        → derived from es_voluntario
--   fecha_limite        → not needed
ALTER TABLE t_motivos_aporte
DROP COLUMN permite_materiales,
DROP COLUMN genera_deuda,
DROP COLUMN fecha_limite;
