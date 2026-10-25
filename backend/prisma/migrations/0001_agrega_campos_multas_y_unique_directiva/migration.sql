-- Migration: Add origen, consolidado, notificado, fecha_sincronizacion to t_multas
-- Change directiva unique constraint and periodo relation

-- AlterTable: t_multas add new fields
ALTER TABLE "t_multas"
  ADD COLUMN IF NOT EXISTS "origen" VARCHAR(20),
  ADD COLUMN IF NOT EXISTS "consolidado" BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS "notificado" BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS "fecha_sincronizacion" TIMESTAMP(6),
  ADD COLUMN IF NOT EXISTS "creado_por" INTEGER;

-- Drop the old partial unique on id_periodo_gestion (only for active president)
DROP INDEX IF EXISTS "uq_presidente_periodo";

-- Add compound unique for directiva (periodo + usuario + cargo)
CREATE UNIQUE INDEX IF NOT EXISTS "t_directivas_id_periodo_gestion_id_usuario_cargo_key"
  ON "t_directivas"("id_periodo_gestion", "id_usuario", "cargo");

-- Add partial unique: only one active president per period
CREATE UNIQUE INDEX IF NOT EXISTS "uq_presidente_activo_periodo"
  ON "t_directivas"("id_periodo_gestion")
  WHERE cargo = 'presidente' AND activo = true;

-- Remove the old unique constraint on id_periodo_gestion if it existed
ALTER TABLE "t_directivas" DROP CONSTRAINT IF EXISTS "t_directivas_id_periodo_gestion_key";