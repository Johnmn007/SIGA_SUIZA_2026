"""Pruebas unitarias e integración para la resolución y reconciliación de carreras.

Garantiza en siga_test que Contabilidad y las demás carreras:
1. Se resuelven por nombre normalizado sin colisiones ni asignación a carreras inactivas.
2. Permiten crear o vincular un Plan MINEDU sin duplicar carreras ni fallar con 400.
3. Reconcilian alumnos desfasados (p. ej. Contabilidad atrapada en ID 5 o en 99)
   protegiendo alumnos manuales sin metadata y matrículas vigentes.
"""
import pytest
import pytest_asyncio
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from shared.career_matcher import (
    extraer_nombre_carrera_metadata,
    normalizar_nombre_carrera,
    resolver_programa_por_nombre,
)
from tests.helpers.jwt_helper import auth_headers
from tests.helpers.module_loader import load_module_component


def test_career_matcher_deterministico():
    catalogo = [
        (1, "DESARROLLO DE SISTEMAS DE INFORMACION", "activo"),
        (2, "Gestión Administrativa", "activo"),
        (3, "Mecatrónica automotriz", "activo"),
        (4, "Carrera Inactiva (Prueba)", "inactivo"),
        (5, "Enfermería Técnica", "activo"),
        (6, "Contabilidad", "activo"),
        (8, "Administración de Operaciones Turísticas", "activo"),
    ]

    assert normalizar_nombre_carrera("  Contabilidad  ") == "CONTABILIDAD"
    assert resolver_programa_por_nombre("CONTABILIDAD", catalogo) == 6
    assert resolver_programa_por_nombre("ENFERMERÍA TÉCNICA", catalogo) == 5
    assert resolver_programa_por_nombre("MECATRÓNICA AUTOMOTRIZ", catalogo) == 3
    assert resolver_programa_por_nombre("ASISTENCIA ADMINISTRATIVA", catalogo) == 2
    assert resolver_programa_por_nombre("ADMINISTRACIÓN DE OPERACIONES TURÍSTICAS", catalogo) == 8
    # Nunca debe mapear a una carrera inactiva aunque su nombre coincida
    assert resolver_programa_por_nombre("Carrera Inactiva (Prueba)", catalogo) is None

    assert (
        extraer_nombre_carrera_metadata({"PROGRAMA DE   ESTUDIOS": "CONTABILIDAD"})
        == "CONTABILIDAD"
    )


@pytest_asyncio.fixture
async def app_programas():
    routes_mod = load_module_component("mod-programas-estudio", "routes")
    app = FastAPI()
    app.include_router(routes_mod.router)
    return app


@pytest_asyncio.fixture
async def app_gestion():
    routes_mod = load_module_component("mod-gestion-academica", "routes")
    app = FastAPI()
    app.include_router(routes_mod.router)
    return app


@pytest_asyncio.fixture
async def entorno_desfase(db_session: AsyncSession):
    async def _wipe():
        for tbl in (
            "matricula_detalles",
            "matriculas",
            "estudiantes",
            "programa_unidades",
            "programa_modulos",
            "programas_estudio",
            "planes_estudio",
        ):
            await db_session.execute(text(f"DELETE FROM {tbl};"))
        await db_session.commit()

    await _wipe()

    await db_session.execute(text("""
        INSERT INTO core_users (id, email, full_name, hashed_password, is_active, is_superuser, created_at, updated_at)
        VALUES (1, 'admin@siga.edu', 'Super Admin Test', 'hash', true, true, NOW(), NOW())
        ON CONFLICT (id) DO UPDATE SET is_superuser = true, is_active = true;
    """))
    await db_session.execute(text("""
        INSERT INTO planes_estudio (id, codigo, nombre, estado, creditos_totales, horas_totales, created_at, updated_at)
        VALUES
            (1, 'J2662-3-001', 'DESARROLLO DE SISTEMAS DE INFORMACION', 'activo', 126, 3264, NOW(), NOW()),
            (5, 'Q3286-3-003', 'Enfermería Técnica', 'activo', 129, 3264, NOW(), NOW()),
            (10, 'M2969-3-001', 'Contabilidad', 'activo', 126, 3264, NOW(), NOW())
        ON CONFLICT (id) DO NOTHING;
    """))
    await db_session.execute(text("""
        INSERT INTO programas_estudio (id, codigo, nombre, creditos_totales, duracion_periodos, modalidad, estado, plan_estudio_id, created_at, updated_at)
        VALUES
            (1, 'J2662-3-001', 'DESARROLLO DE SISTEMAS DE INFORMACION', 126, 6, 'presencial', 'activo', 1, NOW(), NOW()),
            (2, 'M2982-3-001', 'Gestión Administrativa', 131, 6, 'presencial', 'activo', NULL, NOW(), NOW()),
            (3, 'G2145-3-001', 'Mecatrónica automotriz', 129, 6, 'presencial', 'activo', NULL, NOW(), NOW()),
            (4, 'INACTIVO-04', 'Carrera Inactiva (Prueba)', 0, 6, 'presencial', 'inactivo', NULL, NOW(), NOW()),
            (5, 'Q3286-3-003', 'Enfermería Técnica', 129, 6, 'presencial', 'activo', 5, NOW(), NOW())
        ON CONFLICT (id) DO NOTHING;
    """))
    await db_session.execute(text("SELECT setval('programas_estudio_id_seq', 5, true);"))

    # Estudiantes desfasados exactamente como en siga_core:
    # - Contabilidad en programa_id=5 (donde ahora vive Enfermería Técnica)
    # - Enfermería Técnica en programa_id=2 (donde vive Gestión Administrativa)
    # - Asistencia Administrativa en programa_id=4 (carrera inactiva)
    # - Mecatrónica Automotriz en programa_id=99 (desconocido)
    # - Alumno manual sin metadata en programa_id=3 (debe permanecer intacto)
    await db_session.execute(text("""
        INSERT INTO estudiantes (id, codigo_estudiante, dni, nombres, apellidos, programa_id, metadata_admision, estado_academico, created_at, updated_at)
        VALUES
            (101, '2026-70000001', '70000001', 'Ana', 'Quispe', 5, '{"PROGRAMA DE   ESTUDIOS": "CONTABILIDAD"}'::jsonb, 'postulante', NOW(), NOW()),
            (102, '2026-70000002', '70000002', 'Luis', 'Rojas', 2, '{"PROGRAMA DE   ESTUDIOS": "ENFERMERÍA TÉCNICA"}'::jsonb, 'postulante', NOW(), NOW()),
            (103, '2026-70000003', '70000003', 'Rosa', 'Tello', 4, '{"PROGRAMA DE   ESTUDIOS": "ASISTENCIA ADMINISTRATIVA"}'::jsonb, 'postulante', NOW(), NOW()),
            (104, '2026-70000004', '70000004', 'Mario', 'Vega', 99, '{"PROGRAMA DE   ESTUDIOS": "MECATRÓNICA AUTOMOTRIZ"}'::jsonb, 'postulante', NOW(), NOW()),
            (105, '2026-70000005', '70000005', 'Cledy', 'Manual', 3, NULL, 'postulante', NOW(), NOW()),
            (106, '2026-70000006', '70000006', 'Pedro', 'Matriculado', 1, '{"PROGRAMA DE   ESTUDIOS": "CONTABILIDAD"}'::jsonb, 'regular', NOW(), NOW())
        ON CONFLICT (id) DO NOTHING;
    """))
    await db_session.execute(text("""
        INSERT INTO periodos_academicos (id, codigo, fecha_inicio, fecha_fin, estado, created_at, updated_at)
        VALUES (1, '2026-I', NOW(), NOW() + INTERVAL '120 days', 'en_curso', NOW(), NOW())
        ON CONFLICT (id) DO NOTHING;
    """))
    await db_session.execute(text("""
        INSERT INTO matriculas (id, estudiante_id, programa_id, periodo_id, ciclo, estado_matricula, created_at, updated_at)
        VALUES (501, 106, 1, 1, 1, 'activa', NOW(), NOW())
        ON CONFLICT (id) DO NOTHING;
    """))
    await db_session.commit()
    yield
    await _wipe()


@pytest.mark.asyncio
async def test_asegurar_desde_plan_y_reconciliar_contabilidad(
    app_programas, app_gestion, db_session: AsyncSession, entorno_desfase
):
    headers_admin = auth_headers(user_id=1)

    async with AsyncClient(transport=ASGITransport(app=app_programas), base_url="http://test-prog") as c_prog:
        # 1. Crear Contabilidad desde plan MINEDU: recibe id=6 sin fallar
        res1 = await c_prog.post("/programas/asegurar-desde-plan", json={
            "nombre": "Contabilidad",
            "codigo": "M2969-3-001",
            "descripcion": "Carrera importada desde Plan MINEDU",
            "creditos_totales": 126,
            "duracion_periodos": 6,
            "plan_estudio_id": 10,
        }, headers=headers_admin)
        assert res1.status_code == 200, res1.text
        prog_contab = res1.json()
        assert prog_contab["created"] is True
        assert prog_contab["ya_tenia_modulos"] is False
        contab_id = prog_contab["id"]
        assert contab_id == 6

        # 2. Reimportar Contabilidad (o vincular plan a carrera ya existente): no falla ni cambia de ID
        res2 = await c_prog.post("/programas/asegurar-desde-plan", json={
            "nombre": "CONTABILIDAD",
            "codigo": "CON",
            "creditos_totales": 126,
            "duracion_periodos": 6,
            "plan_estudio_id": 10,
        }, headers=headers_admin)
        assert res2.status_code == 200, res2.text
        assert res2.json()["created"] is False
        assert res2.json()["id"] == contab_id
        # Mantiene el código más largo (CNOF M2969-3-001) en lugar de degradarlo a 'CON'
        assert res2.json()["codigo"] == "M2969-3-001"

    async with AsyncClient(transport=ASGITransport(app=app_gestion), base_url="http://test-ges") as c_ges:
        # 3. Dry-run no altera datos y reporta los 4 alumnos desfasados (y 1 protegido con matrícula)
        dry = await c_ges.post("/estudiantes/reconciliar-programas?dry_run=true", headers=headers_admin)
        assert dry.status_code == 200, dry.text
        dry_data = dry.json()
        assert dry_data["dry_run"] is True
        assert dry_data["reconciliados"] == 4
        assert len(dry_data["omitidos_con_matricula"]) == 1
        assert dry_data["omitidos_con_matricula"][0]["dni"] == "70000006"

        # 4. Reconciliación real
        run_rec = await c_ges.post("/estudiantes/reconciliar-programas", headers=headers_admin)
        assert run_rec.status_code == 200, run_rec.text
        assert run_rec.json()["reconciliados"] == 4

        # 5. Filtrar estudiantes por Contabilidad devuelve exactamente a Ana Quispe (101)
        resp_contab = await c_ges.get(f"/estudiantes/?programa_id={contab_id}", headers=headers_admin)
        assert resp_contab.status_code == 200, resp_contab.text
        dnis_contab = [e["dni"] for e in resp_contab.json()]
        assert dnis_contab == ["70000001"]

        # 6. Filtrar por Enfermería (5), Gestión Admin (2) y Mecatrónica (3)
        resp_enf = await c_ges.get("/estudiantes/?programa_id=5", headers=headers_admin)
        assert [e["dni"] for e in resp_enf.json()] == ["70000002"]

        resp_adm = await c_ges.get("/estudiantes/?programa_id=2", headers=headers_admin)
        assert [e["dni"] for e in resp_adm.json()] == ["70000003"]

        resp_mec = await c_ges.get("/estudiantes/?programa_id=3", headers=headers_admin)
        assert sorted(e["dni"] for e in resp_mec.json()) == ["70000004", "70000005"]

        # 7. Alumno matriculado en DSI (id=1) se mantuvo protegido
        resp_dsi = await c_ges.get("/estudiantes/?programa_id=1", headers=headers_admin)
        assert [e["dni"] for e in resp_dsi.json()] == ["70000006"]

        # 8. Ingesta idempotente repara un alumno que estaba en 99
        await db_session.execute(text("UPDATE estudiantes SET programa_id = 99 WHERE id = 101"))
        await db_session.commit()
        ing = await c_ges.post("/admision/ingesta", json={
            "proceso_admision_id": "2026-I",
            "admitidos": [{
                "dni": "70000001",
                "nombres": "Ana",
                "apellidos": "Quispe",
                "programa_id": contab_id,
                "modalidad": "ORDINARIO",
            }],
        }, headers=headers_admin)
        assert ing.status_code == 202, ing.text
        assert ing.json()["estudiantes_revinculados"] == 1
        row_101 = (await db_session.execute(text("SELECT programa_id FROM estudiantes WHERE id = 101"))).scalar()
        assert row_101 == contab_id
