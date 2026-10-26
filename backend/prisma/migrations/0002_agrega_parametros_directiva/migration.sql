-- Agregar parametros de control de fecha de cierre del periodo administrativo de directiva
-- Estos parametros reemplazan el mes hardcodeado (diciembre) en el codigo

INSERT INTO "t_parametros_sistema" ("clave", "valor", "descripcion")
VALUES (
  'directiva.mes_cierre',
  '12',
  'Mes del año (1-12) en el que se habilita el cierre del periodo administrativo y el cambio completo de directiva. Por defecto: 12 (Diciembre).'
)
ON CONFLICT ("clave") DO NOTHING;

INSERT INTO "t_parametros_sistema" ("clave", "valor", "descripcion")
VALUES (
  'directiva.dia_cierre',
  '1',
  'Día del mes (1-31) a partir del cual se permite iniciar el cierre del periodo administrativo. Por defecto: 1 (primer dia del mes).'
)
ON CONFLICT ("clave") DO NOTHING;
