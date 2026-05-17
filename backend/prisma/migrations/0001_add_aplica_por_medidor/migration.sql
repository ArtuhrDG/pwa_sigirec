-- Add aplica_por_medidor column to t_motivos_aporte
ALTER TABLE t_motivos_aporte
ADD COLUMN aplica_por_medidor BOOLEAN NOT NULL DEFAULT FALSE;
