"""Pruebas unitarias puras para PUT /periodos/{periodo_id} (sin BD real).

Ejecutar desde ``siga_backend/modules/mod-programas-estudio``::

    python -m unittest test_periodos_update -v
"""
import os
import sys
import unittest
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import HTTPException

_MOD_DIR = Path(__file__).resolve().parent
_ROOT_DIR = _MOD_DIR.parents[1]
for _p in (str(_MOD_DIR), str(_ROOT_DIR)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

os.environ.setdefault("DB_NAME", "siga_test")
os.environ.setdefault("DB_PASSWORD", "test")

import routes  # noqa: E402
from shared.identity import Identity  # noqa: E402


class _ScalarResult:
    def __init__(self, value):
        self._value = value

    def scalar_one_or_none(self):
        return self._value


def _fake_request():
    return SimpleNamespace(headers={"X-Request-ID": "test-req"})


class TestActualizarPeriodo(unittest.IsolatedAsyncioTestCase):
    async def test_actualiza_codigo_fechas_y_estado(self):
        periodo = SimpleNamespace(
            id=1,
            codigo="2027-I",
            fecha_inicio=datetime(2026, 12, 1),
            fecha_fin=datetime(2027, 8, 31),
            fecha_fin_matricula_regular=datetime(2027, 8, 31),
            fecha_fin_matricula_extemporanea=datetime(2027, 8, 31),
            estado="matricula_abierta",
        )
        db = MagicMock()
        db.execute = AsyncMock(side_effect=[_ScalarResult(periodo), _ScalarResult(None)])
        db.add = MagicMock()
        db.commit = AsyncMock()
        db.refresh = AsyncMock()

        payload = routes.PeriodoFechasUpdate(
            codigo="2026-i",
            fecha_inicio=datetime(2026, 3, 1),
            fecha_fin=datetime(2026, 7, 31),
            fecha_fin_matricula_regular=datetime(2026, 3, 15),
            fecha_fin_matricula_extemporanea=datetime(2026, 3, 30),
            estado="en_curso",
        )
        ident = Identity(user_id=1, roles=["admin"], programa_id=None, is_superuser=True)

        with patch.object(routes, "get_identity", AsyncMock(return_value=ident)):
            res = await routes.actualizar_fechas_periodo(1, payload, _fake_request(), db)

        self.assertEqual(res.codigo, "2026-I")
        self.assertEqual(res.estado, "en_curso")
        self.assertEqual(res.fecha_inicio, datetime(2026, 3, 1))
        self.assertEqual(res.fecha_fin, datetime(2026, 7, 31))
        db.commit.assert_awaited_once()

    async def test_rechaza_codigo_duplicado(self):
        periodo = SimpleNamespace(id=1, codigo="2027-I", estado="matricula_abierta")
        db = MagicMock()
        db.execute = AsyncMock(side_effect=[_ScalarResult(periodo), _ScalarResult(2)])

        payload = routes.PeriodoFechasUpdate(
            codigo="2026-I",
            fecha_inicio=datetime(2026, 3, 1),
            fecha_fin=datetime(2026, 7, 31),
        )
        ident = Identity(user_id=1, roles=["admin"], programa_id=None, is_superuser=False)

        with patch.object(routes, "get_identity", AsyncMock(return_value=ident)):
            with self.assertRaises(HTTPException) as ctx:
                await routes.actualizar_fechas_periodo(1, payload, _fake_request(), db)

        self.assertEqual(ctx.exception.status_code, 400)
        self.assertIn("2026-I", ctx.exception.detail)

    async def test_rechaza_codigo_vacio(self):
        periodo = SimpleNamespace(id=1, codigo="2027-I", estado="matricula_abierta")
        db = MagicMock()
        db.execute = AsyncMock(return_value=_ScalarResult(periodo))

        payload = routes.PeriodoFechasUpdate(
            codigo="   ",
            fecha_inicio=datetime(2026, 3, 1),
            fecha_fin=datetime(2026, 7, 31),
        )
        ident = Identity(user_id=1, roles=["secretaria_academica"], programa_id=None, is_superuser=False)

        with patch.object(routes, "get_identity", AsyncMock(return_value=ident)):
            with self.assertRaises(HTTPException) as ctx:
                await routes.actualizar_fechas_periodo(1, payload, _fake_request(), db)

        self.assertEqual(ctx.exception.status_code, 400)


if __name__ == "__main__":
    unittest.main()
