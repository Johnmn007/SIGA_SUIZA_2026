from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy import MetaData
from sqlalchemy.pool import NullPool
import os
import sys
from datetime import datetime
from sqlalchemy import Column, Integer, DateTime, String, JSON, Boolean, text

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "5432")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASSWORD = os.getenv("DB_PASSWORD")
DB_NAME = os.getenv("DB_NAME", "siga_suiza_2026")

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    DATABASE_URL = f"postgresql+asyncpg://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)

metadata = MetaData()
Base = declarative_base(metadata=metadata)

class TimeStampedMixin:
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class BaseModel(Base, TimeStampedMixin):
    __abstract__ = True
    id = Column(Integer, primary_key=True, index=True)

class OutboxEvent(BaseModel):
    __tablename__ = "outbox_events"
    event_type = Column(String(100), nullable=False)
    payload = Column(JSON, nullable=False)
    published = Column(Boolean, default=False, index=True)

_is_test = (os.getenv("DB_NAME") == "siga_test") or ("pytest" in sys.modules)

_engine_kwargs = {}
if _is_test:
    _engine_kwargs["poolclass"] = NullPool
    _engine_kwargs["echo"] = False
else:
    _engine_kwargs["echo"] = True

engine = create_async_engine(DATABASE_URL, **_engine_kwargs)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def get_db():
    async with AsyncSessionLocal() as db:
        try:
            yield db
        except BaseException:
            await db.rollback()
            raise
        finally:
            await db.close()

async def ensure_schema():
    """Añade de forma idempotente las columnas del proceso de matrícula.

    ``Base.metadata.create_all`` crea tablas nuevas pero NO altera tablas
    existentes, por lo que las columnas agregadas al motor de matrícula se
    aplican aquí con ``ADD COLUMN IF NOT EXISTS`` (no destructivo).
    """
    from sqlalchemy import text

    sentencias = [
        "ALTER TABLE estudiantes ADD COLUMN IF NOT EXISTS plan_estudios_id INTEGER",
        "ALTER TABLE estudiantes ADD COLUMN IF NOT EXISTS ciclo_actual INTEGER DEFAULT 1",
        "ALTER TABLE matriculas ADD COLUMN IF NOT EXISTS ciclo INTEGER",
        "ALTER TABLE matriculas ADD COLUMN IF NOT EXISTS casuistica VARCHAR(50)",
        "ALTER TABLE matriculas ADD COLUMN IF NOT EXISTS boleta_codigo VARCHAR(64)",
        "ALTER TABLE matriculas ADD COLUMN IF NOT EXISTS boleta_emitida_en TIMESTAMP",
        "ALTER TABLE matriculas ADD COLUMN IF NOT EXISTS consolidada BOOLEAN DEFAULT FALSE",
        "ALTER TABLE matriculas ADD COLUMN IF NOT EXISTS registro_academico VARCHAR(50)",
        """
        CREATE TABLE IF NOT EXISTS expedientes_incorporacion (
            id SERIAL PRIMARY KEY,
            created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
            estudiante_id INTEGER NOT NULL REFERENCES estudiantes(id),
            tipo_incorporacion VARCHAR(50) NOT NULL,
            programa_id INTEGER NOT NULL,
            plan_origen_id INTEGER,
            ciclo_destino INTEGER DEFAULT 1,
            periodo_objetivo_id INTEGER,
            codigo_historico VARCHAR(30),
            estado_origen_alumno VARCHAR(30) DEFAULT 'historico',
            numero_resolucion VARCHAR(100),
            fecha_emision DATE,
            institucion_origen VARCHAR(255),
            carrera_origen VARCHAR(255),
            observaciones TEXT,
            estado VARCHAR(40) NOT NULL DEFAULT 'en_revision_coordinacion',
            requiere_direccion BOOLEAN DEFAULT FALSE,
            observacion_revision TEXT,
            resolucion_convalidacion_id INTEGER REFERENCES resoluciones_convalidacion(id),
            registrado_por_id INTEGER,
            registrado_por_nombre VARCHAR(150),
            registrado_por_rol VARCHAR(60),
            validado_coord_por_id INTEGER,
            validado_coord_nombre VARCHAR(150),
            validado_coord_en TIMESTAMP WITHOUT TIME ZONE,
            validado_coord_comentario TEXT,
            validado_sec_por_id INTEGER,
            validado_sec_nombre VARCHAR(150),
            validado_sec_en TIMESTAMP WITHOUT TIME ZONE,
            validado_sec_comentario TEXT,
            validado_dir_por_id INTEGER,
            validado_dir_nombre VARCHAR(150),
            validado_dir_en TIMESTAMP WITHOUT TIME ZONE,
            validado_dir_comentario TEXT,
            aprobado_en TIMESTAMP WITHOUT TIME ZONE,
            trazabilidad JSONB DEFAULT '[]'::jsonb
        )
        """,
        "CREATE INDEX IF NOT EXISTS ix_expedientes_incorporacion_est ON expedientes_incorporacion (estudiante_id)",
        "CREATE INDEX IF NOT EXISTS ix_expedientes_incorporacion_estado ON expedientes_incorporacion (estado)",
        "CREATE INDEX IF NOT EXISTS ix_expedientes_incorporacion_prog ON expedientes_incorporacion (programa_id)",
        """
        CREATE TABLE IF NOT EXISTS expedientes_incorporacion_detalles (
            id SERIAL PRIMARY KEY,
            created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
            expediente_id INTEGER NOT NULL REFERENCES expedientes_incorporacion(id) ON DELETE CASCADE,
            unidad_didactica_id INTEGER NOT NULL,
            ciclo INTEGER,
            curso_origen VARCHAR(255),
            nota DOUBLE PRECISION,
            creditos INTEGER NOT NULL DEFAULT 0,
            estado_curso VARCHAR(30) NOT NULL DEFAULT 'aprobado',
            periodo_referencia VARCHAR(30)
        )
        """,
        "CREATE INDEX IF NOT EXISTS ix_exp_inc_det_exp ON expedientes_incorporacion_detalles (expediente_id)",
        "CREATE INDEX IF NOT EXISTS ix_exp_inc_det_ud ON expedientes_incorporacion_detalles (unidad_didactica_id)",
    ]
    async with engine.begin() as conn:
        for sentencia in sentencias:
            try:
                await conn.execute(text(sentencia))
            except Exception as exc:
                print(f"  • ensure_schema check skipped: {exc}")
    print("Esquema de matrícula verificado/actualizado")


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Migración seguro para BDs existentes: ampliar foto_url a TEXT
        # (permite guardar la foto del estudiante como data-URL base64)
        try:
            await conn.execute(text("ALTER TABLE estudiantes ALTER COLUMN foto_url TYPE TEXT"))
        except Exception as exc:
            print(f"  • foto_url (TEXT) check skipped: {exc}")
    print("Tablas creadas/verificadas")
    await ensure_schema()
