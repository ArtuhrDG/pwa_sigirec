-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "t_info_comunidad" (
    "id_info_comunidad" SERIAL NOT NULL,
    "nombre_comunidad" VARCHAR(200) NOT NULL,
    "direccion" VARCHAR(300),
    "telefono" VARCHAR(50),
    "correo_electronico" VARCHAR(150),
    "fecha_creacion" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "t_info_comunidad_pkey" PRIMARY KEY ("id_info_comunidad")
);

-- CreateTable
CREATE TABLE "t_parametros_sistema" (
    "id_parametro" SERIAL NOT NULL,
    "clave" VARCHAR(100) NOT NULL,
    "valor" VARCHAR(250) NOT NULL,
    "descripcion" TEXT,
    "fecha_actualizacion" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "t_parametros_sistema_pkey" PRIMARY KEY ("id_parametro")
);

-- CreateTable
CREATE TABLE "t_sectores" (
    "id_sector" SERIAL NOT NULL,
    "nombre_sector" VARCHAR(100) NOT NULL,
    "descripcion" VARCHAR(300),
    CONSTRAINT "t_sectores_pkey" PRIMARY KEY ("id_sector")
);

-- CreateTable
CREATE TABLE "t_comuneros" (
    "id_comunero" SERIAL NOT NULL,
    "cedula" VARCHAR(20) NOT NULL,
    "nombres" VARCHAR(100) NOT NULL,
    "apellidos" VARCHAR(100) NOT NULL,
    "genero" VARCHAR(10),
    "telefono" VARCHAR(20),
    "correo_electronico" VARCHAR(150),
    "cantidad_medidores" INTEGER DEFAULT 1,
    "fecha_ingreso" DATE DEFAULT CURRENT_DATE,
    "estado" VARCHAR(20) DEFAULT 'activo',
    "id_sector" INTEGER NOT NULL,
    "fecha_creacion" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "t_comuneros_pkey" PRIMARY KEY ("id_comunero")
);

-- CreateTable
CREATE TABLE "t_roles" (
    "id_rol" SERIAL NOT NULL,
    "nombre_rol" VARCHAR(50) NOT NULL,
    "descripcion" VARCHAR(200),
    CONSTRAINT "t_roles_pkey" PRIMARY KEY ("id_rol")
);

-- CreateTable
CREATE TABLE "t_usuarios" (
    "id_usuario" SERIAL NOT NULL,
    "nombre_usuario" VARCHAR(50) NOT NULL,
    "contrasena_hash" VARCHAR(255) NOT NULL,
    "estado" VARCHAR(20) DEFAULT 'activo',
    "id_comunero" INTEGER,
    "intentos_fallidos" INTEGER DEFAULT 0,
    "bloqueado_hasta" TIMESTAMP(6),
    "ultimo_inicio_sesion" TIMESTAMP(6),
    "fecha_creacion" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "t_usuarios_pkey" PRIMARY KEY ("id_usuario")
);

-- CreateTable
CREATE TABLE "t_usuarios_roles" (
    "id_usuario" INTEGER NOT NULL,
    "id_rol" INTEGER NOT NULL,
    "activo" BOOLEAN DEFAULT true,
    "fecha_asignacion" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "fecha_revocacion" TIMESTAMP(6),
    "motivo_revocacion" VARCHAR(250),
    "revocado_por" INTEGER,
    CONSTRAINT "t_usuarios_roles_pkey" PRIMARY KEY ("id_usuario","id_rol")
);

-- CreateTable
CREATE TABLE "t_periodos_gestion" (
    "id_periodo_gestion" SERIAL NOT NULL,
    "anio" INTEGER NOT NULL,
    "fecha_inicio" DATE NOT NULL,
    "fecha_fin" DATE NOT NULL,
    "saldo_inicial" DECIMAL(12,2) DEFAULT 0,
    "saldo_final" DECIMAL(12,2),
    "estado" VARCHAR(20) DEFAULT 'activo',
    "cerrado_por" INTEGER,
    CONSTRAINT "t_periodos_gestion_pkey" PRIMARY KEY ("id_periodo_gestion")
);

-- CreateTable
CREATE TABLE "t_directivas" (
    "id_directiva" SERIAL NOT NULL,
    "id_periodo_gestion" INTEGER NOT NULL,
    "id_usuario" INTEGER NOT NULL,
    "cargo" VARCHAR(20) NOT NULL,
    "activo" BOOLEAN DEFAULT true,
    "fecha_asignacion" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "fecha_finalizacion" TIMESTAMP(6),
    "motivo_finalizacion" VARCHAR(100),
    "finalizado_por" INTEGER,
    CONSTRAINT "t_directivas_pkey" PRIMARY KEY ("id_directiva")
);

-- CreateTable
CREATE TABLE "t_tipos_movimiento" (
    "id_tipo_movimiento" SERIAL NOT NULL,
    "nombre_tipo_movimiento" VARCHAR(100) NOT NULL,
    "naturaleza" VARCHAR(10) NOT NULL,
    CONSTRAINT "t_tipos_movimiento_pkey" PRIMARY KEY ("id_tipo_movimiento")
);

-- CreateTable
CREATE TABLE "t_movimientos" (
    "id_movimiento" SERIAL NOT NULL,
    "id_tipo_movimiento" INTEGER NOT NULL,
    "id_periodo_gestion" INTEGER NOT NULL,
    "monto" DECIMAL(12,2) NOT NULL,
    "detalle" VARCHAR(250),
    "fecha_movimiento" DATE DEFAULT CURRENT_DATE,
    "estado" VARCHAR(10) DEFAULT 'activo',
    "origen" VARCHAR(10),
    "consolidado" BOOLEAN DEFAULT FALSE,
    "fecha_sincronizacion" TIMESTAMP(6),
    "registrado_por" INTEGER,
    "fecha_creacion" DATE DEFAULT CURRENT_DATE,
    CONSTRAINT "t_movimientos_pkey" PRIMARY KEY ("id_movimiento")
);

-- CreateTable
CREATE TABLE "t_tipos_aporte" (
    "id_tipo_aporte" SERIAL NOT NULL,
    "nombre_tipo_aporte" VARCHAR(100) NOT NULL,
    "descripcion" VARCHAR(300),
    CONSTRAINT "t_tipos_aporte_pkey" PRIMARY KEY ("id_tipo_aporte")
);

-- CreateTable
CREATE TABLE "t_motivos_aporte" (
    "id_motivo_aporte" SERIAL NOT NULL,
    "id_tipo_aporte" INTEGER NOT NULL,
    "descripcion" VARCHAR(250),
    "monto_base" DECIMAL(12,2),
    "aplica_por_medidor" BOOLEAN DEFAULT FALSE,
    "es_voluntario" BOOLEAN DEFAULT FALSE,
    "estado" VARCHAR(20) DEFAULT 'activo',
    "creado_por" INTEGER,
    "fecha_creacion" DATE DEFAULT CURRENT_DATE,
    "fecha_actualizacion" DATE DEFAULT CURRENT_DATE,
    CONSTRAINT "t_motivos_aporte_pkey" PRIMARY KEY ("id_motivo_aporte")
);

-- CreateTable
CREATE TABLE "t_registros_aporte" (
    "id_registro_aporte" SERIAL NOT NULL,
    "id_motivo_aporte" INTEGER NOT NULL,
    "id_comunero" INTEGER NOT NULL,
    "tipo_contribucion" VARCHAR(20),
    "monto" DECIMAL(12,2),
    "estado" VARCHAR(20) DEFAULT 'pendiente',
    "metodo_pago" VARCHAR(20),
    "detalle" VARCHAR(250),
    "fecha_registro" DATE,
    "origen" VARCHAR(20),
    "consolidado" BOOLEAN DEFAULT FALSE,
    "notificado" BOOLEAN DEFAULT FALSE,
    "fecha_sincronizacion" TIMESTAMP(6),
    "registrado_por" INTEGER,
    CONSTRAINT "t_registros_aporte_pkey" PRIMARY KEY ("id_registro_aporte")
);

-- CreateTable
CREATE TABLE "t_tipos_multa" (
    "id_tipo_multa" SERIAL NOT NULL,
    "nombre_tipo_multa" VARCHAR(100) NOT NULL,
    "descripcion" VARCHAR(250),
    CONSTRAINT "t_tipos_multa_pkey" PRIMARY KEY ("id_tipo_multa")
);

-- CreateTable
CREATE TABLE "t_multas" (
    "id_multa" SERIAL NOT NULL,
    "id_tipo_multa" INTEGER NOT NULL,
    "id_comunero" INTEGER NOT NULL,
    "monto" DECIMAL(12,2) NOT NULL,
    "estado" VARCHAR(20) DEFAULT 'pendiente',
    "motivo" VARCHAR(250),
    "fecha_multa" DATE DEFAULT CURRENT_DATE,
    "registrado_por" INTEGER,
    "fecha_pago" DATE,
    "metodo_pago" VARCHAR(20) DEFAULT 'efectivo',
    CONSTRAINT "t_multas_pkey" PRIMARY KEY ("id_multa")
);

-- CreateTable
CREATE TABLE "t_notificaciones" (
    "id_notificacion" SERIAL NOT NULL,
    "id_usuario" INTEGER,
    "titulo" VARCHAR(100) NOT NULL,
    "mensaje" VARCHAR(250) NOT NULL,
    "leida" BOOLEAN DEFAULT false,
    "fecha_envio" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "t_notificaciones_pkey" PRIMARY KEY ("id_notificacion")
);

-- CreateTable
CREATE TABLE "t_tokens_recuperacion" (
    "id_token_recuperacion" SERIAL NOT NULL,
    "id_usuario" INTEGER NOT NULL,
    "token" VARCHAR(255) NOT NULL,
    "fecha_expiracion" TIMESTAMP(6) NOT NULL,
    "usado" BOOLEAN DEFAULT false,
    "fecha_creacion" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "t_tokens_recuperacion_pkey" PRIMARY KEY ("id_token_recuperacion")
);

-- CreateTable
CREATE TABLE "t_suscripciones_push" (
    "id_suscripcion_push" SERIAL NOT NULL,
    "id_usuario" INTEGER NOT NULL,
    "endpoint" TEXT NOT NULL,
    "claves" JSONB NOT NULL,
    "activa" BOOLEAN DEFAULT true,
    "fecha_creacion" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "t_suscripciones_push_pkey" PRIMARY KEY ("id_suscripcion_push")
);

-- CreateIndex
CREATE UNIQUE INDEX "t_parametros_sistema_clave_key" ON "t_parametros_sistema"("clave");
CREATE UNIQUE INDEX "t_comuneros_cedula_key" ON "t_comuneros"("cedula");
CREATE UNIQUE INDEX "t_comuneros_correo_electronico_key" ON "t_comuneros"("correo_electronico");
CREATE INDEX "idx_comuneros_cedula" ON "t_comuneros"("cedula");
CREATE UNIQUE INDEX "t_roles_nombre_rol_key" ON "t_roles"("nombre_rol");
CREATE UNIQUE INDEX "t_usuarios_nombre_usuario_key" ON "t_usuarios"("nombre_usuario");
CREATE UNIQUE INDEX "t_usuarios_id_comunero_key" ON "t_usuarios"("id_comunero");
CREATE UNIQUE INDEX "t_periodos_gestion_anio_key" ON "t_periodos_gestion"("anio");
CREATE UNIQUE INDEX "t_tipos_movimiento_nombre_tipo_movimiento_key" ON "t_tipos_movimiento"("nombre_tipo_movimiento");
CREATE INDEX "idx_movimientos_periodo" ON "t_movimientos"("id_periodo_gestion");
CREATE UNIQUE INDEX "t_tipos_aporte_nombre_tipo_aporte_key" ON "t_tipos_aporte"("nombre_tipo_aporte");
CREATE INDEX "idx_registros_aporte_motivo" ON "t_registros_aporte"("id_motivo_aporte");
CREATE UNIQUE INDEX "t_registros_aporte_id_motivo_aporte_id_comunero_key" ON "t_registros_aporte"("id_motivo_aporte", "id_comunero");
CREATE UNIQUE INDEX "t_tipos_multa_nombre_tipo_multa_key" ON "t_tipos_multa"("nombre_tipo_multa");
CREATE INDEX "idx_multas_comunero" ON "t_multas"("id_comunero");
CREATE INDEX "idx_notificaciones_usuario" ON "t_notificaciones"("id_usuario");
CREATE UNIQUE INDEX "t_tokens_recuperacion_token_key" ON "t_tokens_recuperacion"("token");

-- AddForeignKeys
ALTER TABLE "t_comuneros" ADD CONSTRAINT "t_comuneros_id_sector_fkey" FOREIGN KEY ("id_sector") REFERENCES "t_sectores"("id_sector") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_usuarios" ADD CONSTRAINT "t_usuarios_id_comunero_fkey" FOREIGN KEY ("id_comunero") REFERENCES "t_comuneros"("id_comunero") ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "t_usuarios_roles" ADD CONSTRAINT "t_usuarios_roles_id_rol_fkey" FOREIGN KEY ("id_rol") REFERENCES "t_roles"("id_rol") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_usuarios_roles" ADD CONSTRAINT "t_usuarios_roles_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "t_usuarios"("id_usuario") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "t_usuarios_roles" ADD CONSTRAINT "t_usuarios_roles_revocado_por_fkey" FOREIGN KEY ("revocado_por") REFERENCES "t_usuarios"("id_usuario") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_periodos_gestion" ADD CONSTRAINT "t_periodos_gestion_cerrado_por_fkey" FOREIGN KEY ("cerrado_por") REFERENCES "t_usuarios"("id_usuario") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_directivas" ADD CONSTRAINT "t_directivas_finalizado_por_fkey" FOREIGN KEY ("finalizado_por") REFERENCES "t_usuarios"("id_usuario") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_directivas" ADD CONSTRAINT "t_directivas_id_periodo_gestion_fkey" FOREIGN KEY ("id_periodo_gestion") REFERENCES "t_periodos_gestion"("id_periodo_gestion") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_directivas" ADD CONSTRAINT "t_directivas_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "t_usuarios"("id_usuario") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_movimientos" ADD CONSTRAINT "t_movimientos_id_periodo_gestion_fkey" FOREIGN KEY ("id_periodo_gestion") REFERENCES "t_periodos_gestion"("id_periodo_gestion") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_movimientos" ADD CONSTRAINT "t_movimientos_id_tipo_movimiento_fkey" FOREIGN KEY ("id_tipo_movimiento") REFERENCES "t_tipos_movimiento"("id_tipo_movimiento") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_movimientos" ADD CONSTRAINT "t_movimientos_registrado_por_fkey" FOREIGN KEY ("registrado_por") REFERENCES "t_usuarios"("id_usuario") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_motivos_aporte" ADD CONSTRAINT "t_motivos_aporte_creado_por_fkey" FOREIGN KEY ("creado_por") REFERENCES "t_usuarios"("id_usuario") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_motivos_aporte" ADD CONSTRAINT "t_motivos_aporte_id_tipo_aporte_fkey" FOREIGN KEY ("id_tipo_aporte") REFERENCES "t_tipos_aporte"("id_tipo_aporte") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_registros_aporte" ADD CONSTRAINT "t_registros_aporte_id_comunero_fkey" FOREIGN KEY ("id_comunero") REFERENCES "t_comuneros"("id_comunero") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_registros_aporte" ADD CONSTRAINT "t_registros_aporte_id_motivo_aporte_fkey" FOREIGN KEY ("id_motivo_aporte") REFERENCES "t_motivos_aporte"("id_motivo_aporte") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_registros_aporte" ADD CONSTRAINT "t_registros_aporte_registrado_por_fkey" FOREIGN KEY ("registrado_por") REFERENCES "t_usuarios"("id_usuario") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_multas" ADD CONSTRAINT "t_multas_id_tipo_multa_fkey" FOREIGN KEY ("id_tipo_multa") REFERENCES "t_tipos_multa"("id_tipo_multa") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_multas" ADD CONSTRAINT "t_multas_id_comunero_fkey" FOREIGN KEY ("id_comunero") REFERENCES "t_comuneros"("id_comunero") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_multas" ADD CONSTRAINT "t_multas_registrado_por_fkey" FOREIGN KEY ("registrado_por") REFERENCES "t_usuarios"("id_usuario") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "t_notificaciones" ADD CONSTRAINT "t_notificaciones_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "t_usuarios"("id_usuario") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "t_tokens_recuperacion" ADD CONSTRAINT "t_tokens_recuperacion_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "t_usuarios"("id_usuario") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "t_suscripciones_push" ADD CONSTRAINT "t_suscripciones_push_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "t_usuarios"("id_usuario") ON DELETE CASCADE ON UPDATE NO ACTION;
