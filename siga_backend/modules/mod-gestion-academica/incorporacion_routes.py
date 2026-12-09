"""Rutas de Incorporación Especial, Fiscalización Multi-Despacho y Trazabilidad.

Permite registrar en una transacción atómica estudiantes históricos sin matrícula previa,
traslados internos/externos, convalidaciones y reingresos, sometiéndolos a validación
de Coordinación de Programa, Secretaría Académica y (cuando aplica) Dirección.
"""
from datetime import date, datetime
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from database import OutboxEvent, get_db
from models import (
    ConvalidacionDetalle,
    Estudiante,
    ExpedienteIncorporacion,
    ExpedienteIncorporacionDetalle,
    HistorialAcademico,
    ResolucionConvalidacion,
)
from schemas import (
    IncorporacionEspecialCreate,
    IncorporacionEspecialUpdate,
    RevisionIncorporacionRequest,
)
from seguridad import (
    _tiene_rol,
    acceso_estudiante,
    filtrar_programa,
    identidad,
    programa_obligado,
)
from shared.identity import Identity, es_superadmin

router = APIRouter()

TIPOS_INCORPORACION = {
    "historico_regularizacion": "Regularización Histórica",
    "traslado_interno": "Traslado Interno",
    "traslado_externo": "Traslado Externo",
    "convalidacion": "Convalidación",
    "reingreso": "Reingreso / Reserva",
}

MODALIDAD_POR_TIPO = {
    "historico_regularizacion": "HISTORICO_REGULARIZACION",
    "traslado_interno": "TRASLADO_INTERNO",
    "traslado_externo": "TRASLADO_EXTERNO",
    "convalidacion": "CONVALIDACION",
    "reingreso": "REINGRESO",
}

TIPOS_REQUIEREN_DIRECCION_DEFAULT = {"traslado_interno", "traslado_externo", "convalidacion"}
ESTADOS_CURSO_VALIDOS = {"aprobado", "convalidado", "desaprobado"}
ROLES_REGISTRO_ESPECIAL = {"admin", "secretaria_academica", "secretaria_programa"}
ROLES_BANDEJA_INCORPORACION = {
    "admin",
    "director",
    "secretaria_academica",
    "secretaria_programa",
    "coordinador_programa",
}


async def _nombre_usuario(db: AsyncSession, i: Identity) -> str:
    fila = (await db.execute(
        text("SELECT full_name, email FROM core_users WHERE id = :u"),
        {"u": i.user_id},
    )).mappings().first()
    if fila:
        return fila["full_name"] or fila["email"] or f"Usuario #{i.user_id}"
    return f"Usuario #{i.user_id}"


def _rol_principal(i: Identity) -> str:
    if es_superadmin(i):
        return "superadmin"
    return i.roles[0] if i.roles else "personal"


def _validar_detalles(detalles: list, tipo_incorporacion: str):
    vistas = set()
    for det in detalles:
        estado_curso = (det.estado_curso or "aprobado").strip().lower()
        if estado_curso not in ESTADOS_CURSO_VALIDOS:
            raise HTTPException(
                status_code=400,
                detail=f"Estado de curso inválido '{det.estado_curso}'. Use: {sorted(ESTADOS_CURSO_VALIDOS)}.",
            )
        if det.unidad_didactica_id in vistas:
            raise HTTPException(
                status_code=400,
                detail=f"La unidad didáctica {det.unidad_didactica_id} está duplicada en el expediente.",
            )
        vistas.add(det.unidad_didactica_id)
        if det.nota is not None:
            if det.nota < 0 or det.nota > 20:
                raise HTTPException(
                    status_code=400,
                    detail="Las notas deben estar en la escala vigesimal de 0 a 20.",
                )
            if estado_curso in {"aprobado", "convalidado"} and det.nota < 13:
                raise HTTPException(
                    status_code=400,
                    detail=f"La nota {det.nota} es menor a la nota aprobatoria mínima MINEDU (13).",
                )
            if estado_curso == "desaprobado" and det.nota >= 13:
                raise HTTPException(
                    status_code=400,
                    detail=f"Una unidad marcada como desaprobada (arrastre) no puede tener nota {det.nota} >= 13.",
                )
        if tipo_incorporacion in {"traslado_interno", "traslado_externo", "convalidacion"}:
            if estado_curso == "convalidado" and not (det.curso_origen or "").strip():
                raise HTTPException(
                    status_code=400,
                    detail="En unidades convalidadas debes indicar el nombre o código del curso de origen.",
                )


def _serializar_expediente(exp: ExpedienteIncorporacion, estudiante: Optional[Estudiante] = None) -> dict:
    return {
        "id": exp.id,
        "estudiante_id": exp.estudiante_id,
        "tipo_incorporacion": exp.tipo_incorporacion,
        "tipo_etiqueta": TIPOS_INCORPORACION.get(exp.tipo_incorporacion, exp.tipo_incorporacion),
        "programa_id": exp.programa_id,
        "plan_origen_id": exp.plan_origen_id,
        "ciclo_destino": exp.ciclo_destino,
        "periodo_objetivo_id": exp.periodo_objetivo_id,
        "codigo_historico": exp.codigo_historico,
        "estado_origen_alumno": exp.estado_origen_alumno,
        "numero_resolucion": exp.numero_resolucion,
        "fecha_emision": exp.fecha_emision.isoformat() if exp.fecha_emision else None,
        "institucion_origen": exp.institucion_origen,
        "carrera_origen": exp.carrera_origen,
        "observaciones": exp.observaciones,
        "estado": exp.estado,
        "requiere_direccion": bool(exp.requiere_direccion),
        "observacion_revision": exp.observacion_revision,
        "resolucion_convalidacion_id": exp.resolucion_convalidacion_id,
        "registrado_por_id": exp.registrado_por_id,
        "registrado_por_nombre": exp.registrado_por_nombre,
        "registrado_por_rol": exp.registrado_por_rol,
        "validado_coord_por_id": exp.validado_coord_por_id,
        "validado_coord_nombre": exp.validado_coord_nombre,
        "validado_coord_en": exp.validado_coord_en.isoformat() if exp.validado_coord_en else None,
        "validado_coord_comentario": exp.validado_coord_comentario,
        "validado_sec_por_id": exp.validado_sec_por_id,
        "validado_sec_nombre": exp.validado_sec_nombre,
        "validado_sec_en": exp.validado_sec_en.isoformat() if exp.validado_sec_en else None,
        "validado_sec_comentario": exp.validado_sec_comentario,
        "validado_dir_por_id": exp.validado_dir_por_id,
        "validado_dir_nombre": exp.validado_dir_nombre,
        "validado_dir_en": exp.validado_dir_en.isoformat() if exp.validado_dir_en else None,
        "validado_dir_comentario": exp.validado_dir_comentario,
        "aprobado_en": exp.aprobado_en.isoformat() if exp.aprobado_en else None,
        "created_at": exp.created_at.isoformat() if exp.created_at else None,
        "trazabilidad": list(exp.trazabilidad or []),
        "detalles": [
            {
                "id": d.id,
                "expediente_id": d.expediente_id,
                "unidad_didactica_id": d.unidad_didactica_id,
                "ciclo": d.ciclo,
                "curso_origen": d.curso_origen,
                "nota": d.nota,
                "creditos": d.creditos,
                "estado_curso": d.estado_curso,
                "periodo_referencia": d.periodo_referencia,
            }
            for d in (exp.detalles or [])
        ],
        "estudiante": (
            {
                "id": estudiante.id,
                "codigo_estudiante": estudiante.codigo_estudiante,
                "dni": estudiante.dni,
                "nombres": estudiante.nombres,
                "apellidos": estudiante.apellidos,
                "estado_academico": estudiante.estado_academico,
                "ciclo_actual": estudiante.ciclo_actual,
                "programa_id": estudiante.programa_id,
                "email_personal": estudiante.email_personal,
            }
            if estudiante
            else None
        ),
    }


@router.post("/estudiantes/incorporacion-especial", status_code=status.HTTP_201_CREATED)
async def registrar_incorporacion_especial(
    payload: IncorporacionEspecialCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    i: Identity = Depends(identidad),
):
    """Registra atómicamente un estudiante con trayectoria especial y abre su expediente de validación."""
    if not _tiene_rol(i, ROLES_REGISTRO_ESPECIAL):
        raise HTTPException(
            status_code=403,
            detail="Solo Secretaría Académica, Secretaría de Programa o Administración pueden registrar incorporaciones especiales.",
        )

    tipo = (payload.tipo_incorporacion or "").strip().lower()
    if tipo not in TIPOS_INCORPORACION:
        raise HTTPException(
            status_code=400,
            detail=f"Tipo de incorporación inválido. Use: {sorted(TIPOS_INCORPORACION.keys())}.",
        )

    prog_destino = filtrar_programa(i, payload.estudiante.programa_id)
    if prog_destino != payload.estudiante.programa_id:
        raise HTTPException(
            status_code=403,
            detail="Solo puedes registrar incorporaciones especiales dentro de tu propio programa de estudio.",
        )

    if tipo == "traslado_externo" and not (payload.institucion_origen or "").strip():
        raise HTTPException(
            status_code=400,
            detail="Para un Traslado Externo debes indicar la institución de origen.",
        )

    if tipo in {"traslado_interno", "traslado_externo", "convalidacion"} and not (payload.numero_resolucion or "").strip():
        raise HTTPException(
            status_code=400,
            detail="Para traslados y convalidaciones debes consignar el número de resolución o expediente.",
        )

    _validar_detalles(payload.detalles, tipo)

    if (payload.numero_resolucion or "").strip():
        res_dup = (await db.execute(
            select(ResolucionConvalidacion.id).where(
                ResolucionConvalidacion.numero_resolucion == payload.numero_resolucion.strip()
            )
        )).scalar_one_or_none()
        if res_dup:
            raise HTTPException(
                status_code=409,
                detail=f"Ya existe una resolución registrada con el número '{payload.numero_resolucion.strip()}'.",
            )

    est_in = payload.estudiante
    por_dni = (await db.execute(select(Estudiante).where(Estudiante.dni == est_in.dni.strip()))).scalar_one_or_none()
    db_est: Optional[Estudiante] = None

    if est_in.estudiante_id or (por_dni and est_in.vincular_existente):
        target_id = est_in.estudiante_id or (por_dni.id if por_dni else None)
        db_est = (await db.execute(select(Estudiante).where(Estudiante.id == target_id))).scalar_one_or_none()
        if not db_est:
            raise HTTPException(status_code=404, detail="El estudiante a regularizar no existe.")
        if db_est.dni != est_in.dni.strip() and por_dni and por_dni.id != db_est.id:
            raise HTTPException(status_code=409, detail=f"El DNI {est_in.dni} pertenece a otro estudiante.")

        exp_existente = (await db.execute(
            select(ExpedienteIncorporacion).where(
                ExpedienteIncorporacion.estudiante_id == db_est.id,
                ExpedienteIncorporacion.estado != "rechazado",
            )
        )).scalars().first()
        if exp_existente:
            raise HTTPException(
                status_code=409,
                detail=f"El estudiante ya cuenta con el expediente de incorporación #{exp_existente.id} ({exp_existente.estado}).",
            )
        db_est.programa_id = prog_destino
        db_est.plan_estudios_id = payload.plan_origen_id
        db_est.ciclo_actual = max(1, int(payload.ciclo_destino or 1))
        db_est.modalidad_admision = MODALIDAD_POR_TIPO[tipo]
        db_est.estado_academico = "en_validacion"
    else:
        if por_dni:
            raise HTTPException(
                status_code=409,
                detail=f"El DNI {est_in.dni} ya está registrado para {por_dni.nombres} {por_dni.apellidos} ({por_dni.codigo_estudiante}). Si deseas regularizar su expediente sin duplicarlo, usa 'Vincular alumno existente'.",
            )
        cod_dup = (await db.execute(
            select(Estudiante.id).where(Estudiante.codigo_estudiante == est_in.codigo_estudiante.strip())
        )).scalar_one_or_none()
        if cod_dup:
            raise HTTPException(
                status_code=409,
                detail=f"El código de estudiante '{est_in.codigo_estudiante.strip()}' ya está asignado a otro alumno.",
            )
        if est_in.email_institucional:
            email_dup = (await db.execute(
                select(Estudiante.id).where(Estudiante.email_institucional == str(est_in.email_institucional))
            )).scalar_one_or_none()
            if email_dup:
                raise HTTPException(status_code=409, detail="El correo institucional ya está asignado a otro estudiante.")

        db_est = Estudiante(
            codigo_estudiante=est_in.codigo_estudiante.strip(),
            dni=est_in.dni.strip(),
            nombres=est_in.nombres.strip(),
            apellidos=est_in.apellidos.strip(),
            fecha_nacimiento=est_in.fecha_nacimiento,
            programa_id=prog_destino,
            plan_estudios_id=payload.plan_origen_id,
            ciclo_actual=max(1, int(payload.ciclo_destino or 1)),
            email_institucional=str(est_in.email_institucional) if est_in.email_institucional else None,
            email_personal=str(est_in.email_personal) if est_in.email_personal else None,
            celular=est_in.celular,
            direccion_domicilio=est_in.direccion_domicilio,
            foto_url=est_in.foto_url,
            pago_matricula=bool(est_in.pago_matricula),
            documentos_completos=bool(est_in.documentos_completos),
            modalidad_admision=MODALIDAD_POR_TIPO[tipo],
            estado_academico="en_validacion",
            metadata_admision={
                "incorporacion_especial": True,
                "tipo_incorporacion": tipo,
                "institucion_origen": payload.institucion_origen,
            },
        )
        db.add(db_est)
        await db.flush()

    ahora = datetime.utcnow()
    nombre_reg = await _nombre_usuario(db, i)
    rol_reg = _rol_principal(i)
    requiere_dir = (
        bool(payload.requiere_direccion)
        if payload.requiere_direccion is not None
        else (tipo in TIPOS_REQUIEREN_DIRECCION_DEFAULT)
    )

    evento_inicial = {
        "etapa": "registro",
        "accion": "registrado",
        "estado_resultante": "en_revision_coordinacion",
        "usuario_id": i.user_id,
        "usuario_nombre": nombre_reg,
        "rol": rol_reg,
        "fecha": ahora.isoformat() + "Z",
        "comentario": payload.observaciones or f"Expediente iniciado por {TIPOS_INCORPORACION[tipo]}.",
    }

    db_exp = ExpedienteIncorporacion(
        estudiante_id=db_est.id,
        tipo_incorporacion=tipo,
        programa_id=prog_destino,
        plan_origen_id=payload.plan_origen_id,
        ciclo_destino=max(1, int(payload.ciclo_destino or 1)),
        periodo_objetivo_id=payload.periodo_objetivo_id,
        codigo_historico=est_in.codigo_estudiante.strip(),
        estado_origen_alumno=payload.estado_origen_alumno or "historico",
        numero_resolucion=payload.numero_resolucion.strip() if payload.numero_resolucion else None,
        fecha_emision=payload.fecha_emision,
        institucion_origen=payload.institucion_origen.strip() if payload.institucion_origen else None,
        carrera_origen=payload.carrera_origen.strip() if payload.carrera_origen else None,
        observaciones=payload.observaciones,
        estado="en_revision_coordinacion",
        requiere_direccion=requiere_dir,
        registrado_por_id=i.user_id,
        registrado_por_nombre=nombre_reg,
        registrado_por_rol=rol_reg,
        trazabilidad=[evento_inicial],
    )
    db.add(db_exp)
    await db.flush()

    for det in payload.detalles:
        db.add(
            ExpedienteIncorporacionDetalle(
                expediente_id=db_exp.id,
                unidad_didactica_id=det.unidad_didactica_id,
                ciclo=det.ciclo,
                curso_origen=det.curso_origen.strip() if det.curso_origen else None,
                nota=det.nota,
                creditos=int(det.creditos or 0),
                estado_curso=(det.estado_curso or "aprobado").strip().lower(),
                periodo_referencia=det.periodo_referencia,
            )
        )

    outbox_payload = {
        "event_id": str(uuid.uuid4()),
        "event_type": "gestion_academica.incorporacion.registrada",
        "source": "mod-gestion-academica",
        "timestamp": ahora.isoformat() + "Z",
        "version": "1.0.0",
        "data": {
            "expediente_id": db_exp.id,
            "estudiante_id": db_est.id,
            "dni": db_est.dni,
            "tipo_incorporacion": tipo,
            "programa_id": prog_destino,
            "unidades_cargadas": len(payload.detalles),
            "usuario_id": i.user_id,
        },
        "metadata": {"request_id": request.headers.get("X-Request-ID", "unknown")},
    }
    db.add(OutboxEvent(event_type=outbox_payload["event_type"], payload=outbox_payload))

    await db.commit()
    res = await db.execute(
        select(ExpedienteIncorporacion)
        .options(selectinload(ExpedienteIncorporacion.detalles))
        .where(ExpedienteIncorporacion.id == db_exp.id)
    )
    exp_final = res.scalar_one()
    return _serializar_expediente(exp_final, db_est)


@router.get("/incorporaciones/")
async def listar_incorporaciones(
    estado: Optional[str] = None,
    programa_id: Optional[int] = None,
    estudiante_id: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
    i: Identity = Depends(identidad),
):
    """Lista expedientes de incorporación especial filtrados por rol y carrera."""
    if not _tiene_rol(i, ROLES_BANDEJA_INCORPORACION):
        raise HTTPException(
            status_code=403,
            detail="No tienes permisos para consultar la bandeja de incorporaciones especiales.",
        )

    prog_scope = filtrar_programa(i, programa_id)
    q = (
        select(ExpedienteIncorporacion)
        .options(selectinload(ExpedienteIncorporacion.detalles))
        .order_by(ExpedienteIncorporacion.created_at.desc(), ExpedienteIncorporacion.id.desc())
    )
    if prog_scope is not None:
        q = q.where(ExpedienteIncorporacion.programa_id == prog_scope)
    if estado:
        q = q.where(ExpedienteIncorporacion.estado == estado.strip().lower())
    if estudiante_id is not None:
        q = q.where(ExpedienteIncorporacion.estudiante_id == estudiante_id)

    expedientes = (await db.execute(q)).scalars().all()
    est_ids = list({e.estudiante_id for e in expedientes})
    estudiantes_map = {}
    if est_ids:
        filas_est = (await db.execute(select(Estudiante).where(Estudiante.id.in_(est_ids)))).scalars().all()
        estudiantes_map = {e.id: e for e in filas_est}

    return [_serializar_expediente(exp, estudiantes_map.get(exp.estudiante_id)) for exp in expedientes]


@router.get("/incorporaciones/{expediente_id}")
async def obtener_incorporacion(
    expediente_id: int,
    db: AsyncSession = Depends(get_db),
    i: Identity = Depends(identidad),
):
    if not _tiene_rol(i, ROLES_BANDEJA_INCORPORACION):
        raise HTTPException(status_code=403, detail="Sin permiso para ver expedientes de incorporación.")

    exp = (await db.execute(
        select(ExpedienteIncorporacion)
        .options(selectinload(ExpedienteIncorporacion.detalles))
        .where(ExpedienteIncorporacion.id == expediente_id)
    )).scalar_one_or_none()
    if not exp:
        raise HTTPException(status_code=404, detail="Expediente de incorporación no encontrado.")

    prog_oblig = programa_obligado(i)
    if prog_oblig is not None and exp.programa_id != prog_oblig:
        raise HTTPException(status_code=403, detail="Este expediente pertenece a otra carrera.")

    est = (await db.execute(select(Estudiante).where(Estudiante.id == exp.estudiante_id))).scalar_one_or_none()
    return _serializar_expediente(exp, est)


@router.put("/incorporaciones/{expediente_id}")
async def subsanar_incorporacion(
    expediente_id: int,
    payload: IncorporacionEspecialUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    i: Identity = Depends(identidad),
):
    """Permite subsanar in-place un expediente observado sin duplicar al estudiante."""
    if not _tiene_rol(i, ROLES_REGISTRO_ESPECIAL):
        raise HTTPException(status_code=403, detail="No tienes permisos para subsanar expedientes.")

    exp = (await db.execute(
        select(ExpedienteIncorporacion)
        .options(selectinload(ExpedienteIncorporacion.detalles))
        .where(ExpedienteIncorporacion.id == expediente_id)
    )).scalar_one_or_none()
    if not exp:
        raise HTTPException(status_code=404, detail="Expediente no encontrado.")

    prog_oblig = programa_obligado(i)
    if prog_oblig is not None and exp.programa_id != prog_oblig:
        raise HTTPException(status_code=403, detail="Este expediente pertenece a otro programa de estudio.")

    if exp.estado != "observado":
        raise HTTPException(
            status_code=409,
            detail=f"Solo se pueden subsanar expedientes en estado 'observado' (estado actual: '{exp.estado}').",
        )

    if payload.detalles is not None:
        _validar_detalles(payload.detalles, exp.tipo_incorporacion)
        exp.detalles.clear()
        await db.flush()
        for det in payload.detalles:
            exp.detalles.append(
                ExpedienteIncorporacionDetalle(
                    expediente_id=exp.id,
                    unidad_didactica_id=det.unidad_didactica_id,
                    ciclo=det.ciclo,
                    curso_origen=det.curso_origen.strip() if det.curso_origen else None,
                    nota=det.nota,
                    creditos=int(det.creditos or 0),
                    estado_curso=(det.estado_curso or "aprobado").strip().lower(),
                    periodo_referencia=det.periodo_referencia,
                )
            )

    if payload.plan_origen_id is not None:
        exp.plan_origen_id = payload.plan_origen_id
    if payload.ciclo_destino is not None:
        exp.ciclo_destino = max(1, int(payload.ciclo_destino))
    if payload.periodo_objetivo_id is not None:
        exp.periodo_objetivo_id = payload.periodo_objetivo_id
    if payload.numero_resolucion is not None:
        exp.numero_resolucion = payload.numero_resolucion.strip() or None
    if payload.fecha_emision is not None:
        exp.fecha_emision = payload.fecha_emision
    if payload.institucion_origen is not None:
        exp.institucion_origen = payload.institucion_origen.strip() or None
    if payload.carrera_origen is not None:
        exp.carrera_origen = payload.carrera_origen.strip() or None
    if payload.observaciones is not None:
        exp.observaciones = payload.observaciones

    ahora = datetime.utcnow()
    nombre_usr = await _nombre_usuario(db, i)
    est = (await db.execute(select(Estudiante).where(Estudiante.id == exp.estudiante_id))).scalar_one_or_none()
    if est:
        est.plan_estudios_id = exp.plan_origen_id
        est.ciclo_actual = exp.ciclo_destino
        est.estado_academico = "en_validacion"

    exp.estado = "en_revision_coordinacion"
    exp.observacion_revision = None
    traza = list(exp.trazabilidad or [])
    traza.append({
        "etapa": "subsanacion",
        "accion": "subsanado",
        "estado_resultante": "en_revision_coordinacion",
        "usuario_id": i.user_id,
        "usuario_nombre": nombre_usr,
        "rol": _rol_principal(i),
        "fecha": ahora.isoformat() + "Z",
        "comentario": payload.observaciones or "Expediente subsanado y reenviado a Coordinación.",
    })
    exp.trazabilidad = traza

    db.add(OutboxEvent(
        event_type="gestion_academica.incorporacion.subsanada",
        payload={
            "event_id": str(uuid.uuid4()),
            "expediente_id": exp.id,
            "estudiante_id": exp.estudiante_id,
            "usuario_id": i.user_id,
            "timestamp": ahora.isoformat() + "Z",
        },
    ))
    await db.commit()
    res = await db.execute(
        select(ExpedienteIncorporacion)
        .options(selectinload(ExpedienteIncorporacion.detalles))
        .where(ExpedienteIncorporacion.id == exp.id)
    )
    return _serializar_expediente(res.scalar_one(), est)


@router.post("/incorporaciones/{expediente_id}/revisar")
async def revisar_incorporacion(
    expediente_id: int,
    payload: RevisionIncorporacionRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    i: Identity = Depends(identidad),
):
    """Ejecuta la fiscalización escalonada: Coordinación -> Secretaría Académica -> Dirección."""
    accion = (payload.accion or "").strip().lower()
    if accion not in {"aprobar", "observar", "rechazar"}:
        raise HTTPException(status_code=400, detail="Acción inválida. Use: aprobar, observar o rechazar.")

    if accion in {"observar", "rechazar"} and not (payload.comentario or "").strip():
        raise HTTPException(status_code=400, detail=f"Debes indicar un motivo o comentario para {accion} el expediente.")

    exp = (await db.execute(
        select(ExpedienteIncorporacion)
        .options(selectinload(ExpedienteIncorporacion.detalles))
        .where(ExpedienteIncorporacion.id == expediente_id)
    )).scalar_one_or_none()
    if not exp:
        raise HTTPException(status_code=404, detail="Expediente de incorporación no encontrado.")

    estado_actual = exp.estado
    if estado_actual in {"aprobado", "rechazado"}:
        raise HTTPException(status_code=409, detail=f"El expediente ya fue cerrado con estado '{estado_actual}'.")
    if estado_actual == "observado":
        raise HTTPException(status_code=409, detail="El expediente está observado esperando subsanación de Registro.")

    # Validar autoridad exacta del despacho en turno
    prog_oblig = programa_obligado(i)
    if prog_oblig is not None and exp.programa_id != prog_oblig:
        raise HTTPException(status_code=403, detail="No puedes revisar expedientes de otra carrera.")

    roles_permitidos_por_etapa = {
        "en_revision_coordinacion": {"admin", "coordinador_programa"},
        "en_revision_secretaria": {"admin", "secretaria_academica"},
        "en_revision_direccion": {"admin", "director"},
    }
    requeridos = roles_permitidos_por_etapa.get(estado_actual, {"admin"})
    if not _tiene_rol(i, requeridos):
        raise HTTPException(
            status_code=403,
            detail=f"La etapa actual '{estado_actual}' requiere aprobación de: {', '.join(sorted(requeridos))}.",
        )

    ahora = datetime.utcnow()
    nombre_usr = await _nombre_usuario(db, i)
    rol_usr = _rol_principal(i)
    est = (await db.execute(select(Estudiante).where(Estudiante.id == exp.estudiante_id))).scalar_one_or_none()
    traza = list(exp.trazabilidad or [])

    if accion in {"observar", "rechazar"}:
        nuevo_estado = "observado" if accion == "observar" else "rechazado"
        exp.estado = nuevo_estado
        exp.observacion_revision = payload.comentario.strip()
        if est:
            est.estado_academico = "observado" if accion == "observar" else "rechazado"
        traza.append({
            "etapa": estado_actual,
            "accion": accion,
            "estado_resultante": nuevo_estado,
            "usuario_id": i.user_id,
            "usuario_nombre": nombre_usr,
            "rol": rol_usr,
            "fecha": ahora.isoformat() + "Z",
            "comentario": payload.comentario.strip(),
        })
        exp.trazabilidad = traza
        db.add(OutboxEvent(
            event_type=f"gestion_academica.incorporacion.{nuevo_estado}",
            payload={
                "event_id": str(uuid.uuid4()),
                "expediente_id": exp.id,
                "estudiante_id": exp.estudiante_id,
                "usuario_id": i.user_id,
                "motivo": payload.comentario.strip(),
            },
        ))
        await db.commit()
        return _serializar_expediente(exp, est)

    # Flujo de aprobación por etapa
    consolidar = False
    if estado_actual == "en_revision_coordinacion":
        exp.validado_coord_por_id = i.user_id
        exp.validado_coord_nombre = nombre_usr
        exp.validado_coord_en = ahora
        exp.validado_coord_comentario = payload.comentario
        exp.estado = "en_revision_secretaria"
    elif estado_actual == "en_revision_secretaria":
        exp.validado_sec_por_id = i.user_id
        exp.validado_sec_nombre = nombre_usr
        exp.validado_sec_en = ahora
        exp.validado_sec_comentario = payload.comentario
        if exp.requiere_direccion:
            exp.estado = "en_revision_direccion"
        else:
            exp.estado = "aprobado"
            consolidar = True
    elif estado_actual == "en_revision_direccion":
        exp.validado_dir_por_id = i.user_id
        exp.validado_dir_nombre = nombre_usr
        exp.validado_dir_en = ahora
        exp.validado_dir_comentario = payload.comentario
        exp.estado = "aprobado"
        consolidar = True

    traza.append({
        "etapa": estado_actual,
        "accion": "aprobado",
        "estado_resultante": exp.estado,
        "usuario_id": i.user_id,
        "usuario_nombre": nombre_usr,
        "rol": rol_usr,
        "fecha": ahora.isoformat() + "Z",
        "comentario": payload.comentario or "Visto bueno otorgado.",
    })
    exp.trazabilidad = traza

    if consolidar:
        exp.aprobado_en = ahora
        if est:
            est.ciclo_actual = exp.ciclo_destino
            est.plan_estudios_id = exp.plan_origen_id
            est.estado_academico = "reingresante" if exp.tipo_incorporacion == "reingreso" else "historico"

        # Si el expediente incluye convalidación o traslado, formaliza una única ResolucionConvalidacion oficial
        if exp.tipo_incorporacion in {"traslado_interno", "traslado_externo", "convalidacion"}:
            aprob_detalles = [d for d in exp.detalles if d.estado_curso in {"aprobado", "convalidado"}]
            if aprob_detalles and not exp.resolucion_convalidacion_id:
                nro_res = (exp.numero_resolucion or f"RD-INC-{exp.id}").strip()
                res_exist = (await db.execute(
                    select(ResolucionConvalidacion).where(ResolucionConvalidacion.numero_resolucion == nro_res)
                )).scalar_one_or_none()
                if res_exist:
                    raise HTTPException(
                        status_code=409,
                        detail=f"Conflicto: la resolución '{nro_res}' ya fue registrada previamente.",
                    )
                db_res = ResolucionConvalidacion(
                    estudiante_id=exp.estudiante_id,
                    numero_resolucion=nro_res,
                    fecha_emision=exp.fecha_emision or date.today(),
                    tipo_convalidacion=TIPOS_INCORPORACION[exp.tipo_incorporacion],
                    institucion_origen=exp.institucion_origen,
                    estado="aprobado",
                )
                db.add(db_res)
                await db.flush()
                for d in aprob_detalles:
                    db.add(
                        ConvalidacionDetalle(
                            resolucion_id=db_res.id,
                            unidad_destino_id=d.unidad_didactica_id,
                            curso_origen=d.curso_origen or f"UD #{d.unidad_didactica_id}",
                            nota_reconocida=d.nota,
                            creditos_reconocidos=d.creditos,
                        )
                    )
                exp.resolucion_convalidacion_id = db_res.id

        db.add(
            HistorialAcademico(
                estudiante_id=exp.estudiante_id,
                periodo_id=exp.periodo_objetivo_id,
                estado=TIPOS_INCORPORACION.get(exp.tipo_incorporacion, exp.tipo_incorporacion),
                fecha_registro=date.today(),
                resolucion=exp.numero_resolucion,
                observaciones=(
                    f"Incorporación aprobada hasta ciclo {exp.ciclo_destino}. "
                    f"Registró: {exp.registrado_por_nombre}; "
                    f"Coord: {exp.validado_coord_nombre or '—'}; "
                    f"Sec. Acad: {exp.validado_sec_nombre or '—'}"
                    + (f"; Dir: {exp.validado_dir_nombre}" if exp.validado_dir_nombre else "")
                ),
            )
        )

    db.add(OutboxEvent(
        event_type="gestion_academica.incorporacion.aprobada" if consolidar else "gestion_academica.incorporacion.visada",
        payload={
            "event_id": str(uuid.uuid4()),
            "expediente_id": exp.id,
            "estudiante_id": exp.estudiante_id,
            "estado": exp.estado,
            "usuario_id": i.user_id,
            "rol": rol_usr,
            "timestamp": ahora.isoformat() + "Z",
        },
    ))

    await db.commit()
    res = await db.execute(
        select(ExpedienteIncorporacion)
        .options(selectinload(ExpedienteIncorporacion.detalles))
        .where(ExpedienteIncorporacion.id == exp.id)
    )
    return _serializar_expediente(res.scalar_one(), est)


@router.get("/estudiantes/{estudiante_id}/trazabilidad", dependencies=[Depends(acceso_estudiante)])
async def trazabilidad_estudiante(estudiante_id: int, db: AsyncSession = Depends(get_db)):
    """Línea de tiempo unificada del estudiante: origen de incorporación, validaciones y matrículas."""
    est = (await db.execute(select(Estudiante).where(Estudiante.id == estudiante_id))).scalar_one_or_none()
    if not est:
        raise HTTPException(status_code=404, detail="Estudiante no encontrado.")

    exps = (await db.execute(
        select(ExpedienteIncorporacion)
        .options(selectinload(ExpedienteIncorporacion.detalles))
        .where(ExpedienteIncorporacion.estudiante_id == estudiante_id)
        .order_by(ExpedienteIncorporacion.created_at.desc())
    )).scalars().all()

    eventos = (await db.execute(
        select(HistorialAcademico)
        .where(HistorialAcademico.estudiante_id == estudiante_id)
        .order_by(HistorialAcademico.fecha_registro.desc(), HistorialAcademico.id.desc())
    )).scalars().all()

    resoluciones = (await db.execute(
        select(ResolucionConvalidacion)
        .options(selectinload(ResolucionConvalidacion.detalles))
        .where(ResolucionConvalidacion.estudiante_id == estudiante_id)
        .order_by(ResolucionConvalidacion.fecha_emision.desc())
    )).scalars().all()

    mats = (await db.execute(
        text("""
            SELECT m.id, m.periodo_id, pa.codigo AS periodo_codigo, m.ciclo, m.casuistica,
                   m.estado_matricula, m.boleta_codigo, m.created_at
            FROM matriculas m
            LEFT JOIN periodos_academicos pa ON pa.id = m.periodo_id
            WHERE m.estudiante_id = :eid
            ORDER BY m.created_at ASC
        """),
        {"eid": estudiante_id},
    )).mappings().all()

    return {
        "estudiante": {
            "id": est.id,
            "codigo_estudiante": est.codigo_estudiante,
            "dni": est.dni,
            "nombres": est.nombres,
            "apellidos": est.apellidos,
            "estado_academico": est.estado_academico,
            "modalidad_admision": est.modalidad_admision,
            "ciclo_actual": est.ciclo_actual,
            "plan_estudios_id": est.plan_estudios_id,
        },
        "expedientes_incorporacion": [_serializar_expediente(e) for e in exps],
        "eventos_institucionales": [
            {
                "id": ev.id,
                "estado": ev.estado,
                "periodo_id": ev.periodo_id,
                "resolucion": ev.resolucion,
                "observaciones": ev.observaciones,
                "fecha": ev.fecha_registro.isoformat() if ev.fecha_registro else None,
            }
            for ev in eventos
        ],
        "resoluciones_convalidacion": [
            {
                "id": r.id,
                "numero_resolucion": r.numero_resolucion,
                "tipo_convalidacion": r.tipo_convalidacion,
                "institucion_origen": r.institucion_origen,
                "fecha_emision": r.fecha_emision.isoformat() if r.fecha_emision else None,
                "estado": r.estado,
                "total_unidades": len(r.detalles or []),
            }
            for r in resoluciones
        ],
        "matriculas": [
            {
                "id": m["id"],
                "periodo_id": m["periodo_id"],
                "periodo_codigo": m["periodo_codigo"],
                "ciclo": m["ciclo"],
                "casuistica": m["casuistica"],
                "estado_matricula": m["estado_matricula"],
                "boleta_codigo": m["boleta_codigo"],
                "created_at": m["created_at"].isoformat() if m["created_at"] else None,
            }
            for m in mats
        ],
    }
