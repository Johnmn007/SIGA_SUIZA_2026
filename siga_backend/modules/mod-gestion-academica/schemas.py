from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List
from datetime import date, datetime

class EstudianteBase(BaseModel):
    codigo_estudiante: str
    dni: str
    nombres: str
    apellidos: str
    fecha_nacimiento: Optional[date] = None
    programa_id: Optional[int] = None
    email_institucional: Optional[EmailStr] = None
    email_personal: Optional[EmailStr] = None
    celular: Optional[str] = None
    direccion_domicilio: Optional[str] = None
    foto_url: Optional[str] = None
    pago_matricula: Optional[bool] = False
    documentos_completos: Optional[bool] = True
    fecha_limite_documentos: Optional[datetime] = None
    modalidad_admision: Optional[str] = "ORDINARIO"
    metadata_admision: Optional[dict] = {}

class EstudianteCreate(EstudianteBase):
    pass

class EstudianteUpdate(BaseModel):
    codigo_estudiante: Optional[str] = None
    dni: Optional[str] = None
    nombres: Optional[str] = None
    apellidos: Optional[str] = None
    fecha_nacimiento: Optional[date] = None
    programa_id: Optional[int] = None
    email_institucional: Optional[EmailStr] = None
    email_personal: Optional[EmailStr] = None
    celular: Optional[str] = None
    direccion_domicilio: Optional[str] = None
    estado_academico: Optional[str] = None
    foto_url: Optional[str] = None
    observaciones: Optional[str] = None
    pago_matricula: Optional[bool] = None
    documentos_completos: Optional[bool] = None
    fecha_limite_documentos: Optional[datetime] = None
    modalidad_admision: Optional[str] = "ORDINARIO"
    metadata_admision: Optional[dict] = {}

class EstudianteResponse(EstudianteBase):
    id: int
    estado_academico: Optional[str] = "regular"
    foto_url: Optional[str] = None
    observaciones: Optional[str] = None
    pago_matricula: Optional[bool] = False
    documentos_completos: Optional[bool] = True
    fecha_limite_documentos: Optional[datetime] = None
    modalidad_admision: Optional[str] = "ORDINARIO"
    metadata_admision: Optional[dict] = {}
    model_config = ConfigDict(from_attributes=True)

class MatriculaDetalleBase(BaseModel):
    unidad_didactica_id: int
    creditos: int

class MatriculaDetalleCreate(MatriculaDetalleBase):
    pass

class MatriculaDetalleResponse(MatriculaDetalleBase):
    id: int
    estado_curso: str
    model_config = ConfigDict(from_attributes=True)

class MatriculaBase(BaseModel):
    estudiante_id: int
    programa_id: int
    periodo_id: int
    tipo_ingreso: Optional[str] = "Ordinario"
    observaciones: Optional[str] = None

class MatriculaCreate(MatriculaBase):
    detalles: List[MatriculaDetalleCreate]

class MatriculaResponse(MatriculaBase):
    id: int
    estado_matricula: str
    detalles: List[MatriculaDetalleResponse] = []
    # Solo al matricular: cuenta del alumno creada o reactivada (usuario DNI@siga.edu)
    cuenta_alumno: Optional[dict] = None
    model_config = ConfigDict(from_attributes=True)

class IngestaAdmitido(BaseModel):
    dni: str
    nombres: str
    apellidos: str
    programa_id: int
    periodo_id: Optional[int] = 1
    celular: Optional[str] = None
    email_personal: Optional[str] = None
    fecha_nacimiento: Optional[str] = None
    modalidad: Optional[str] = "ORDINARIO"
    metadata_completa: Optional[dict] = {}

class IngestaMasivaRequest(BaseModel):
    proceso_admision_id: Optional[str] = "ADM-2026-I"
    admitidos: List[IngestaAdmitido]

# ================================
# BOLETIN DE NOTAS
class BoletinCurso(BaseModel):
    unidad_nombre: str
    creditos: int
    nota_c1: Optional[int] = None
    nota_c2: Optional[int] = None
    nota_c3: Optional[int] = None
    nota_final: Optional[int] = None
    estado: str = "cursando"

class BoletinHistorial(BaseModel):
    periodo_codigo: str
    promedio: Optional[int] = None
    cursos_aprobados: int = 0
    cursos_desaprobados: int = 0

class BoletinResponse(BaseModel):
    estudiante: dict
    matricula_estado: dict
    estado_academico: str
    progreso_creditos: dict
    cursos_periodo: List[BoletinCurso]
    resumen: dict
    historial: List[BoletinHistorial]
    observaciones: Optional[str] = None

# FASE 4: CASUISTICAS Y TRAMITES
# ================================

class HistorialAcademicoCreate(BaseModel):
    estudiante_id: int
    periodo_id: int
    estado: str
    resolucion: Optional[str] = None
    observaciones: Optional[str] = None

class HistorialAcademicoResponse(HistorialAcademicoCreate):
    id: int
    fecha_registro: date
    model_config = ConfigDict(from_attributes=True)

class BeneficioEstudianteCreate(BaseModel):
    estudiante_id: int
    tipo_beneficio: str
    porcentaje_descuento: float
    condicion_mantenimiento: Optional[str] = None
    periodo_validez_inicio_id: int
    periodo_validez_fin_id: Optional[int] = None
    activo: bool = True

class BeneficioEstudianteResponse(BeneficioEstudianteCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)

class SolicitudTramiteCreate(BaseModel):
    estudiante_id: int
    tipo_tramite: str
    observaciones: Optional[str] = None

class SolicitudTramiteResponse(SolicitudTramiteCreate):
    id: int
    estado: str
    fecha_solicitud: date
    fecha_resolucion: Optional[date] = None
    documento_url: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class ConvalidacionDetalleCreate(BaseModel):
    unidad_destino_id: int
    curso_origen: str
    nota_reconocida: Optional[float] = None
    creditos_reconocidos: Optional[int] = None

class ConvalidacionDetalleResponse(ConvalidacionDetalleCreate):
    id: int
    resolucion_id: int
    model_config = ConfigDict(from_attributes=True)

class ResolucionConvalidacionCreate(BaseModel):
    estudiante_id: int
    numero_resolucion: str
    fecha_emision: date
    tipo_convalidacion: str
    institucion_origen: Optional[str] = None
    detalles: List[ConvalidacionDetalleCreate]

class ResolucionConvalidacionResponse(BaseModel):
    id: int
    estudiante_id: int
    numero_resolucion: str
    fecha_emision: date
    tipo_convalidacion: str
    institucion_origen: Optional[str] = None
    estado: str
    detalles: List[ConvalidacionDetalleResponse] = []
    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# Expedientes de Incorporación Especial y Trazabilidad
# ---------------------------------------------------------------------------

class IncorporacionDetalleInput(BaseModel):
    unidad_didactica_id: int
    ciclo: Optional[int] = None
    curso_origen: Optional[str] = None
    nota: Optional[float] = None
    creditos: int = 0
    estado_curso: str = "aprobado"  # aprobado | convalidado | desaprobado
    periodo_referencia: Optional[str] = None


class IncorporacionDetalleResponse(IncorporacionDetalleInput):
    id: int
    expediente_id: int
    model_config = ConfigDict(from_attributes=True)


class IncorporacionEstudiantePayload(BaseModel):
    estudiante_id: Optional[int] = None
    vincular_existente: bool = False
    codigo_estudiante: str
    dni: str
    nombres: str
    apellidos: str
    fecha_nacimiento: Optional[date] = None
    programa_id: int
    email_institucional: Optional[EmailStr] = None
    email_personal: Optional[EmailStr] = None
    celular: Optional[str] = None
    direccion_domicilio: Optional[str] = None
    foto_url: Optional[str] = None
    pago_matricula: bool = False
    documentos_completos: bool = True


class IncorporacionEspecialCreate(BaseModel):
    tipo_incorporacion: str
    plan_origen_id: Optional[int] = None
    ciclo_destino: int = 1
    periodo_objetivo_id: Optional[int] = None
    estado_origen_alumno: Optional[str] = "historico"
    numero_resolucion: Optional[str] = None
    fecha_emision: Optional[date] = None
    institucion_origen: Optional[str] = None
    carrera_origen: Optional[str] = None
    observaciones: Optional[str] = None
    requiere_direccion: Optional[bool] = None
    estudiante: IncorporacionEstudiantePayload
    detalles: List[IncorporacionDetalleInput] = []


class IncorporacionEspecialUpdate(BaseModel):
    plan_origen_id: Optional[int] = None
    ciclo_destino: Optional[int] = None
    periodo_objetivo_id: Optional[int] = None
    numero_resolucion: Optional[str] = None
    fecha_emision: Optional[date] = None
    institucion_origen: Optional[str] = None
    carrera_origen: Optional[str] = None
    observaciones: Optional[str] = None
    detalles: Optional[List[IncorporacionDetalleInput]] = None


class RevisionIncorporacionRequest(BaseModel):
    accion: str  # aprobar | observar | rechazar
    comentario: Optional[str] = None


class ExpedienteIncorporacionResponse(BaseModel):
    id: int
    estudiante_id: int
    tipo_incorporacion: str
    programa_id: int
    plan_origen_id: Optional[int] = None
    ciclo_destino: int
    periodo_objetivo_id: Optional[int] = None
    codigo_historico: Optional[str] = None
    estado_origen_alumno: Optional[str] = None
    numero_resolucion: Optional[str] = None
    fecha_emision: Optional[date] = None
    institucion_origen: Optional[str] = None
    carrera_origen: Optional[str] = None
    observaciones: Optional[str] = None
    estado: str
    requiere_direccion: bool
    observacion_revision: Optional[str] = None
    resolucion_convalidacion_id: Optional[int] = None
    registrado_por_id: Optional[int] = None
    registrado_por_nombre: Optional[str] = None
    registrado_por_rol: Optional[str] = None
    validado_coord_por_id: Optional[int] = None
    validado_coord_nombre: Optional[str] = None
    validado_coord_en: Optional[datetime] = None
    validado_coord_comentario: Optional[str] = None
    validado_sec_por_id: Optional[int] = None
    validado_sec_nombre: Optional[str] = None
    validado_sec_en: Optional[datetime] = None
    validado_sec_comentario: Optional[str] = None
    validado_dir_por_id: Optional[int] = None
    validado_dir_nombre: Optional[str] = None
    validado_dir_en: Optional[datetime] = None
    validado_dir_comentario: Optional[str] = None
    aprobado_en: Optional[datetime] = None
    trazabilidad: List[dict] = []
    detalles: List[IncorporacionDetalleResponse] = []
    model_config = ConfigDict(from_attributes=True)


