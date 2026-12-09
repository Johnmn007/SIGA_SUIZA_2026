import pytest
import pytest_asyncio
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timedelta

from tests.helpers.jwt_helper import auth_headers
from tests.helpers.module_loader import load_module_component


@pytest_asyncio.fixture
async def app_gestion():
    # Cargar rutas de mod-gestion-academica apuntando al motor aislado siga_test
    routes_mod = load_module_component("mod-gestion-academica", "routes")
    inc_mod = load_module_component("mod-gestion-academica", "incorporacion_routes")
    mat_mod = load_module_component("mod-gestion-academica", "matricula_routes")

    app = FastAPI()
    app.include_router(routes_mod.router)
    app.include_router(inc_mod.router)
    app.include_router(mat_mod.router)
    return app


@pytest_asyncio.fixture
async def clean_inc_tables(db_session: AsyncSession):
    async def _wipe():
        for tbl in (
            "expedientes_incorporacion_detalles",
            "expedientes_incorporacion",
            "convalidaciones_detalle",
            "resoluciones_convalidacion",
            "historial_academico",
        ):
            await db_session.execute(text(f"DELETE FROM {tbl};"))
        await db_session.commit()

    await _wipe()
    yield
    await _wipe()


@pytest_asyncio.fixture
async def setup_despachos_y_malla(db_session: AsyncSession, clean_inc_tables):
    """Prepara roles, despachos (Sec. Prog, Coord 1/2, Sec. Acad, Director), malla y periodo 2026-II."""
    await db_session.execute(text("""
        INSERT INTO planes_estudio (id, codigo, nombre, estado, creditos_totales, horas_totales, created_at, updated_at)
        VALUES (1, 'DSI-2026', 'Desarrollo de Sistemas de Información', 'activo', 120, 2400, NOW(), NOW())
        ON CONFLICT (id) DO NOTHING;
    """))
    await db_session.execute(text("""
        INSERT INTO programas_estudio (id, codigo, nombre, creditos_totales, duracion_periodos, modalidad, estado, plan_estudio_id, created_at, updated_at)
        VALUES
            (1, '0584722', 'Desarrollo de Sistemas de Información', 120, 6, 'presencial', 'activo', 1, NOW(), NOW()),
            (2, '0584723', 'Contabilidad', 120, 6, 'presencial', 'activo', 1, NOW(), NOW())
        ON CONFLICT (id) DO NOTHING;
    """))
    await db_session.execute(text("""
        INSERT INTO programa_modulos (id, programa_id, periodo, nombre, creditos, horas_totales)
        VALUES (1, 1, 1, 'Módulo 1: Fundamentos TI', 20, 400)
        ON CONFLICT (id) DO NOTHING;
    """))
    await db_session.execute(text("""
        INSERT INTO programa_unidades (id, programa_modulo_id, nombre, horas_teoria, horas_practica, creditos, orden)
        VALUES
            (101, 1, 'Fundamentos de Programación', 2, 4, 4, 1),
            (102, 1, 'Arquitectura de Computadoras', 2, 2, 3, 2)
        ON CONFLICT (id) DO NOTHING;
    """))

    now = datetime.utcnow()
    await db_session.execute(text("""
        INSERT INTO periodos_academicos (id, codigo, fecha_inicio, fecha_fin, estado, created_at, updated_at)
        VALUES (2, '2026-II', :ini, :fin, 'matricula_abierta', NOW(), NOW())
        ON CONFLICT (id) DO UPDATE SET codigo = '2026-II', estado = 'matricula_abierta';
    """), {"ini": now - timedelta(days=5), "fin": now + timedelta(days=90)})

    # Roles adicionales para Secretaría de Programa y Dirección
    await db_session.execute(text("""
        INSERT INTO core_roles (id, name, description, created_at) VALUES
            (5, 'secretaria_academica', 'Secretaría Académica', NOW()),
            (6, 'secretaria_programa', 'Secretaría de Programa', NOW()),
            (7, 'director', 'Dirección General', NOW())
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
    """))
    await db_session.execute(text("""
        INSERT INTO core_users (id, email, full_name, hashed_password, is_active, is_superuser, created_at) VALUES
            (40, 'sec.acad@siga.edu', 'Lic. Sofía Secretaría Acad', 'hash_test', true, false, NOW()),
            (41, 'sec.prog1@siga.edu', 'Ana Secretaría Prog 1', 'hash_test', true, false, NOW()),
            (42, 'director@siga.edu', 'Dr. Carlos Director', 'hash_test', true, false, NOW())
        ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, is_active = true;
    """))
    await db_session.execute(text("""
        INSERT INTO core_user_roles (user_id, role_id) VALUES
            (40, 5),
            (41, 6),
            (42, 7)
        ON CONFLICT DO NOTHING;
    """))
    await db_session.execute(text("""
        INSERT INTO perfiles_personal (id, user_id, condicion_laboral, cargo_funcional, programa_estudio_id) VALUES
            (40, 40, 'NOMBRADO', 'Secretaría Académica', NULL),
            (41, 41, 'CONTRATADO', 'Secretaría Programa 1', 1),
            (42, 42, 'DESIGNADO', 'Director General', NULL)
        ON CONFLICT (id) DO UPDATE SET programa_estudio_id = EXCLUDED.programa_estudio_id;
    """))
    await db_session.commit()


@pytest.mark.asyncio
async def test_flujo_completo_traslado_externo_fiscalizacion_y_habilitacion_2026_ii(
    app_gestion,
    setup_despachos_y_malla,
):
    async with AsyncClient(transport=ASGITransport(app=app_gestion), base_url="http://test-ga") as client:
        # 1. Secretaría de Programa (user 41, Prog 1) registra Traslado Externo atómico
        payload = {
            "tipo_incorporacion": "traslado_externo",
            "plan_origen_id": 1,
            "ciclo_destino": 2,
            "periodo_objetivo_id": 2,
            "numero_resolucion": "RD-099-2026-SUIZA",
            "fecha_emision": "2026-08-01",
            "institucion_origen": "IESTP Amazonas",
            "carrera_origen": "Computación e Informática",
            "observaciones": "Traslado externo con certificado visado",
            "estudiante": {
                "codigo_estudiante": "2024-900123",
                "dni": "76543210",
                "nombres": "Mateo",
                "apellidos": "Salazar Vargas",
                "programa_id": 1,
                "email_personal": "mateo.salazar@ejemplo.pe",
                "pago_matricula": True,
                "documentos_completos": True,
            },
            "detalles": [
                {
                    "unidad_didactica_id": 101,
                    "ciclo": 1,
                    "curso_origen": "Algoritmos I",
                    "nota": 16,
                    "creditos": 4,
                    "estado_curso": "convalidado",
                    "periodo_referencia": "2024-I",
                },
                {
                    "unidad_didactica_id": 102,
                    "ciclo": 1,
                    "curso_origen": "Hardware Básico",
                    "nota": 10,
                    "creditos": 3,
                    "estado_curso": "desaprobado",
                    "periodo_referencia": "2024-I",
                },
            ],
        }
        r_create = await client.post(
            "/estudiantes/incorporacion-especial",
            json=payload,
            headers=auth_headers(41),
        )
        assert r_create.status_code == 201, r_create.text
        exp = r_create.json()
        exp_id = exp["id"]
        est_id = exp["estudiante_id"]
        assert exp["estado"] == "en_revision_coordinacion"
        assert exp["requiere_direccion"] is True
        assert exp["estudiante"]["estado_academico"] == "en_validacion"

        # 2. Mientras no esté aprobado, NO debe aparecer en el padrón de 2026-II ni permitir matrícula
        r_padron_pend = await client.get("/estudiantes/?periodo_id=2&programa_id=1", headers=auth_headers(40))
        assert r_padron_pend.status_code == 200
        assert all(row["id"] != est_id for row in r_padron_pend.json())

        r_mat_pend = await client.post(
            "/matriculas/",
            json={
                "estudiante_id": est_id,
                "programa_id": 1,
                "periodo_id": 2,
                "detalles": [{"unidad_didactica_id": 102, "creditos": 3}],
            },
            headers=auth_headers(40),
        )
        assert r_mat_pend.status_code == 400
        assert "en_revision_coordinacion" in r_mat_pend.json()["detail"]

        # 3. Coordinador de OTRO programa (user 3, Prog 2) debe recibir 403
        r_coord_otro = await client.post(
            f"/incorporaciones/{exp_id}/revisar",
            json={"accion": "aprobar", "comentario": "Intento indebido"},
            headers=auth_headers(3),
        )
        assert r_coord_otro.status_code == 403

        # Secretaría Académica (user 40) NO puede saltarse a Coordinación en etapa en_revision_coordinacion
        r_salto = await client.post(
            f"/incorporaciones/{exp_id}/revisar",
            json={"accion": "aprobar"},
            headers=auth_headers(40),
        )
        assert r_salto.status_code == 403

        # 4. Coordinador Prog 1 (user 2) OBSERVA el expediente; Secretaría (user 41) subsana in-place sin duplicar alumno
        r_obs = await client.post(
            f"/incorporaciones/{exp_id}/revisar",
            json={"accion": "observar", "comentario": "Falta precisar nota de certificado."},
            headers=auth_headers(2),
        )
        assert r_obs.status_code == 200
        assert r_obs.json()["estado"] == "observado"

        payload_sub = {
            "observaciones": "Nota verificada en certificado visado.",
            "detalles": payload["detalles"],
        }
        r_sub = await client.put(
            f"/incorporaciones/{exp_id}",
            json=payload_sub,
            headers=auth_headers(41),
        )
        assert r_sub.status_code == 200
        assert r_sub.json()["estado"] == "en_revision_coordinacion"
        assert r_sub.json()["estudiante_id"] == est_id

        # 5. Circuito completo: Coordinador (user 2) -> Sec. Académica (user 40) -> Director (user 42)
        r_c = await client.post(
            f"/incorporaciones/{exp_id}/revisar",
            json={"accion": "aprobar", "comentario": "Equivalencia curricular conforme."},
            headers=auth_headers(2),
        )
        assert r_c.status_code == 200
        assert r_c.json()["estado"] == "en_revision_secretaria"

        r_s = await client.post(
            f"/incorporaciones/{exp_id}/revisar",
            json={"accion": "aprobar", "comentario": "Certificado visado conforme."},
            headers=auth_headers(40),
        )
        assert r_s.status_code == 200
        assert r_s.json()["estado"] == "en_revision_direccion"

        r_d = await client.post(
            f"/incorporaciones/{exp_id}/revisar",
            json={"accion": "aprobar", "comentario": "Autorizado por Resolución Directoral."},
            headers=auth_headers(42),
        )
        assert r_d.status_code == 200
        fin = r_d.json()
        assert fin["estado"] == "aprobado"
        assert fin["resolucion_convalidacion_id"] is not None
        assert fin["estudiante"]["estado_academico"] == "historico"

        # 6. Ya aprobado, queda habilitado en el padrón 2026-II como 'historico'
        r_padron_ok = await client.get("/estudiantes/?periodo_id=2&programa_id=1", headers=auth_headers(40))
        assert r_padron_ok.status_code == 200
        habilitado = next((row for row in r_padron_ok.json() if row["id"] == est_id), None)
        assert habilitado is not None
        assert habilitado["condicion_periodo"] == "historico"

        # 7. Boletín y Trazabilidad reflejan convalidado (101), desaprobado (102) y firmas de los despachos
        r_bol = await client.get(f"/estudiantes/{est_id}/boletin?periodo_id=2", headers=auth_headers(40))
        assert r_bol.status_code == 200
        bol = r_bol.json()
        assert bol["trazabilidad_incorporacion"]["numero_resolucion"] == "RD-099-2026-SUIZA"
        assert bol["trazabilidad_incorporacion"]["validado_coord"] == "Coord Programa A"
        assert bol["trazabilidad_incorporacion"]["validado_sec"] == "Lic. Sofía Secretaría Acad"
        assert bol["trazabilidad_incorporacion"]["validado_dir"] == "Dr. Carlos Director"
        assert bol["progreso_creditos"]["creditos_aprobados"] == 4

        unidades_bol = {u["nombre"]: u for c in bol["ciclos"] for u in c["unidades"]}
        assert unidades_bol["Fundamentos de Programación"]["nota"] == 16
        assert unidades_bol["Fundamentos de Programación"]["origen_registro"] == "convalidacion"
        assert unidades_bol["Fundamentos de Programación"]["resolucion_origen"] == "RD-099-2026-SUIZA"
        assert unidades_bol["Arquitectura de Computadoras"]["estado"] == "desaprobado"
        assert unidades_bol["Arquitectura de Computadoras"]["origen_registro"] == "traslado_externo"

        r_traza = await client.get(f"/estudiantes/{est_id}/trazabilidad", headers=auth_headers(40))
        assert r_traza.status_code == 200
        traza = r_traza.json()
        assert len(traza["resoluciones_convalidacion"]) == 1
        assert len(traza["eventos_institucionales"]) == 1
        acciones = [e["accion"] for e in traza["expedientes_incorporacion"][0]["trazabilidad"]]
        assert acciones == ["registrado", "observar", "subsanado", "aprobado", "aprobado", "aprobado"]


@pytest.mark.asyncio
async def test_historico_sin_direccion_y_vinculacion_postulante_sin_duplicar(
    app_gestion,
    setup_despachos_y_malla,
):
    """Un postulante ya creado en Registro puede regularizarse vía vincular_existente=True
    sin duplicar su ficha, aprobarse en 2 etapas (Coord -> Sec. Acad) y pasar propuesta de matrícula."""
    async with AsyncClient(transport=ASGITransport(app=app_gestion), base_url="http://test-ga") as client:
        # 1. Estudiante creado primero como postulante normal
        r_post = await client.post(
            "/estudiantes/",
            json={
                "codigo_estudiante": "2026-000888",
                "dni": "70112233",
                "nombres": "Elena",
                "apellidos": "Ríos Quispe",
                "programa_id": 1,
            },
            headers=auth_headers(40),
        )
        assert r_post.status_code == 201, r_post.text
        est_id = r_post.json()["id"]

        # 2. Intentar registrar de nuevo el mismo DNI sin vincular -> 409 (no duplica)
        r_dup = await client.post(
            "/estudiantes/incorporacion-especial",
            json={
                "tipo_incorporacion": "historico_regularizacion",
                "ciclo_destino": 2,
                "estudiante": {
                    "codigo_estudiante": "2025-000888",
                    "dni": "70112233",
                    "nombres": "Elena",
                    "apellidos": "Ríos Quispe",
                    "programa_id": 1,
                },
                "detalles": [],
            },
            headers=auth_headers(40),
        )
        assert r_dup.status_code == 409

        # 3. Vincular al estudiante existente sin duplicarlo
        r_inc = await client.post(
            "/estudiantes/incorporacion-especial",
            json={
                "tipo_incorporacion": "historico_regularizacion",
                "ciclo_destino": 2,
                "periodo_objetivo_id": 2,
                "numero_resolucion": "ACTA-HIST-2025-12",
                "estudiante": {
                    "estudiante_id": est_id,
                    "vincular_existente": True,
                    "codigo_estudiante": "2026-000888",
                    "dni": "70112233",
                    "nombres": "Elena",
                    "apellidos": "Ríos Quispe",
                    "programa_id": 1,
                },
                "detalles": [
                    {
                        "unidad_didactica_id": 101,
                        "ciclo": 1,
                        "nota": 15,
                        "creditos": 4,
                        "estado_curso": "aprobado",
                        "periodo_referencia": "2025-I",
                    }
                ],
            },
            headers=auth_headers(40),
        )
        assert r_inc.status_code == 201, r_inc.text
        exp = r_inc.json()
        assert exp["estudiante_id"] == est_id
        assert exp["requiere_direccion"] is False

        # Coordinador (user 2) -> Sec. Académica (user 40) -> consolida directo sin Dirección
        r_c = await client.post(
            f"/incorporaciones/{exp['id']}/revisar",
            json={"accion": "aprobar"},
            headers=auth_headers(2),
        )
        assert r_c.status_code == 200
        assert r_c.json()["estado"] == "en_revision_secretaria"

        r_s = await client.post(
            f"/incorporaciones/{exp['id']}/revisar",
            json={"accion": "aprobar"},
            headers=auth_headers(40),
        )
        assert r_s.status_code == 200
        assert r_s.json()["estado"] == "aprobado"
        assert r_s.json()["estudiante"]["estado_academico"] == "historico"
