"""Permisos por rol de Gestión Académica.

El gateway solo comprueba que el rol tenga permiso de lectura sobre el módulo; con eso,
cualquier cuenta (incluso de estudiante) podía leer los datos personales de todos los alumnos
y todos los pagos de Caja. Aquí se decide quién ve qué, a partir de la identidad firmada por
el gateway (shared.identity).
"""
import os
import sys

from fastapi import Depends, HTTPException, Request
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

_RAIZ_BACKEND = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if _RAIZ_BACKEND not in sys.path:
    sys.path.insert(0, _RAIZ_BACKEND)

from shared.identity import Identity, get_identity, es_superadmin  # noqa: E402
from database import get_db  # noqa: E402

# Roles que trabajan con el padrón completo de alumnos (Registro, Matrícula, Caja, Trámites, Admisión).
ROLES_PADRON = {"admin", "director", "secretaria_academica", "secretaria_programa", "admin_admision", "caja_tesoreria"}
# Roles que ven todos los pagos de Caja.
ROLES_CAJA = {"admin", "caja_tesoreria"}


def _tiene_rol(i: Identity, roles: set) -> bool:
    return es_superadmin(i) or bool(set(i.roles) & roles)


def es_personal(i: Identity) -> bool:
    """Cualquier rol del instituto distinto de estudiante."""
    return es_superadmin(i) or any(r != "estudiante" for r in i.roles)


async def identidad(request: Request, db: AsyncSession = Depends(get_db)) -> Identity:
    return await get_identity(request, db)


async def solo_padron(i: Identity = Depends(identidad)) -> Identity:
    if not _tiene_rol(i, ROLES_PADRON):
        raise HTTPException(status_code=403, detail="No tienes permiso para ver el padrón de estudiantes.")
    return i


async def solo_caja(i: Identity = Depends(identidad)) -> Identity:
    if not _tiene_rol(i, ROLES_CAJA):
        raise HTTPException(status_code=403, detail="No tienes permiso para ver los pagos de Caja.")
    return i


async def solo_personal(i: Identity = Depends(identidad)) -> Identity:
    if not es_personal(i):
        raise HTTPException(status_code=403, detail="Esta información es solo para el personal del instituto.")
    return i


async def id_ficha_propia(db: AsyncSession, i: Identity):
    """Id del alumno cuya ficha tiene el mismo correo que la cuenta (institucional o personal)."""
    correo = (await db.execute(text("SELECT email FROM core_users WHERE id = :u"), {"u": i.user_id})).scalar()
    if not correo:
        return None
    # También la cuenta automática del alumno: <DNI>@siga.edu (ver cuenta_estudiante.py)
    return (await db.execute(text(
        "SELECT id FROM estudiantes WHERE lower(trim(email_institucional)) = lower(trim(:c)) "
        "OR lower(trim(email_personal)) = lower(trim(:c)) "
        "OR lower(trim(:c)) = trim(dni) || '@siga.edu' ORDER BY id LIMIT 1"
    ), {"c": correo})).scalar()


# Roles que trabajan con TODAS las carreras (no se limitan a una).
ROLES_TODAS_CARRERAS = {"admin", "director", "secretaria_academica", "admin_admision", "caja_tesoreria"}
# Roles que trabajan solo con SU carrera (perfiles_personal.programa_estudio_id).
ROLES_DE_CARRERA = {"secretaria_programa", "coordinador_programa"}


def programa_obligado(i: Identity):
    """Carrera a la que se limita el usuario, o None si puede ver todas.

    La secretaria de programa y el coordinador solo trabajan con su carrera: antes la pantalla
    filtraba, pero el servidor les entregaba los alumnos de todas las carreras.
    """
    if _tiene_rol(i, ROLES_TODAS_CARRERAS):
        return None
    if set(i.roles) & ROLES_DE_CARRERA and i.programa_id:
        return i.programa_id
    return None


def filtrar_programa(i: Identity, programa_id):
    """Programa que debe usar la consulta: el del usuario si está limitado a su carrera."""
    obligado = programa_obligado(i)
    return obligado if obligado is not None else programa_id


async def acceso_estudiante(estudiante_id: int, i: Identity = Depends(identidad),
                            db: AsyncSession = Depends(get_db)) -> Identity:
    """Quién puede ver la ficha / boletín de un alumno.

    - Admin, dirección, secretaría académica, admisión y caja: cualquier alumno.
    - Secretaria de programa y coordinador: alumnos de su carrera (o matriculados en ella).
    - Docente: alumnos matriculados en las unidades de su carga lectiva.
    - Estudiante: solo su propia ficha.
    """
    if _tiene_rol(i, ROLES_TODAS_CARRERAS):
        return i
    if set(i.roles) & ROLES_DE_CARRERA and i.programa_id:
        de_su_carrera = (await db.execute(text(
            "SELECT 1 FROM estudiantes WHERE id = :e AND programa_id = :p "
            "UNION SELECT 1 FROM matriculas WHERE estudiante_id = :e AND programa_id = :p LIMIT 1"
        ), {"e": estudiante_id, "p": i.programa_id})).first()
        if de_su_carrera:
            return i
    if "docente" in i.roles:
        es_su_alumno = (await db.execute(text(
            "SELECT 1 FROM matricula_detalles d JOIN matriculas m ON m.id = d.matricula_id "
            "JOIN carga_lectiva c ON c.unidad_didactica_id = d.unidad_didactica_id "
            "AND c.periodo_id = m.periodo_id AND c.docente_id = :u "
            "WHERE m.estudiante_id = :e LIMIT 1"
        ), {"e": estudiante_id, "u": i.user_id})).first()
        if es_su_alumno:
            return i
    if await id_ficha_propia(db, i) == estudiante_id:
        return i
    if es_personal(i):
        raise HTTPException(status_code=403, detail="Este alumno no pertenece a tu carrera ni a tus cursos.")
    raise HTTPException(status_code=403, detail="Solo puedes ver tu propia información.")
