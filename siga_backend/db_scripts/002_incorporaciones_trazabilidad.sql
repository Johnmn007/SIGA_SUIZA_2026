-- ==============================================================================
-- Migración 002: Expedientes de Incorporación Especial y Trazabilidad Multi-Despacho
-- Archivo: siga_backend/db_scripts/002_incorporaciones_trazabilidad.sql
-- ==============================================================================

CREATE TABLE IF NOT EXISTS expedientes_incorporacion (
    id SERIAL PRIMARY KEY,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    estudiante_id INTEGER NOT NULL REFERENCES estudiantes(id),
    tipo_incorporacion VARCHAR(50) NOT NULL,
    programa_id INTEGER NOT NULL,
    plan_origen_id INTEGER NULL,
    ciclo_destino INTEGER DEFAULT 1,
    periodo_objetivo_id INTEGER NULL,
    codigo_historico VARCHAR(30) NULL,
    estado_origen_alumno VARCHAR(30) DEFAULT 'historico',
    numero_resolucion VARCHAR(100) NULL,
    fecha_emision DATE NULL,
    institucion_origen VARCHAR(255) NULL,
    carrera_origen VARCHAR(255) NULL,
    observaciones TEXT NULL,
    estado VARCHAR(40) NOT NULL DEFAULT 'en_revision_coordinacion',
    requiere_direccion BOOLEAN DEFAULT FALSE,
    observacion_revision TEXT NULL,
    resolucion_convalidacion_id INTEGER NULL REFERENCES resoluciones_convalidacion(id),
    registrado_por_id INTEGER NULL,
    registrado_por_nombre VARCHAR(150) NULL,
    registrado_por_rol VARCHAR(60) NULL,
    validado_coord_por_id INTEGER NULL,
    validado_coord_nombre VARCHAR(150) NULL,
    validado_coord_en TIMESTAMP WITHOUT TIME ZONE NULL,
    validado_coord_comentario TEXT NULL,
    validado_sec_por_id INTEGER NULL,
    validado_sec_nombre VARCHAR(150) NULL,
    validado_sec_en TIMESTAMP WITHOUT TIME ZONE NULL,
    validado_sec_comentario TEXT NULL,
    validado_dir_por_id INTEGER NULL,
    validado_dir_nombre VARCHAR(150) NULL,
    validado_dir_en TIMESTAMP WITHOUT TIME ZONE NULL,
    validado_dir_comentario TEXT NULL,
    aprobado_en TIMESTAMP WITHOUT TIME ZONE NULL,
    trazabilidad JSONB DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS ix_expedientes_incorporacion_est ON expedientes_incorporacion (estudiante_id);
CREATE INDEX IF NOT EXISTS ix_expedientes_incorporacion_estado ON expedientes_incorporacion (estado);
CREATE INDEX IF NOT EXISTS ix_expedientes_incorporacion_prog ON expedientes_incorporacion (programa_id);

CREATE TABLE IF NOT EXISTS expedientes_incorporacion_detalles (
    id SERIAL PRIMARY KEY,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    expediente_id INTEGER NOT NULL REFERENCES expedientes_incorporacion(id) ON DELETE CASCADE,
    unidad_didactica_id INTEGER NOT NULL,
    ciclo INTEGER NULL,
    curso_origen VARCHAR(255) NULL,
    nota DOUBLE PRECISION NULL,
    creditos INTEGER NOT NULL DEFAULT 0,
    estado_curso VARCHAR(30) NOT NULL DEFAULT 'aprobado',
    periodo_referencia VARCHAR(30) NULL
);

CREATE INDEX IF NOT EXISTS ix_exp_inc_det_exp ON expedientes_incorporacion_detalles (expediente_id);
CREATE INDEX IF NOT EXISTS ix_exp_inc_det_ud ON expedientes_incorporacion_detalles (unidad_didactica_id);
