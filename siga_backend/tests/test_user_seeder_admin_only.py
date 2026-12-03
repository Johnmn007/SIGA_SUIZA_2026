"""Prueba unitaria para asegurar que UserSeeder cree únicamente al usuario admin."""
import sys
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock

_BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

from app.core.identity.models import CoreRole  # noqa: E402
from app.core.identity.seeds.user_seeder import UserSeeder  # noqa: E402


class _ScalarsWrapper:
    def __init__(self, items):
        self._items = items

    def all(self):
        return self._items


class _Result:
    def __init__(self, items):
        self._items = items

    def scalars(self):
        return _ScalarsWrapper(self._items)


class TestUserSeederAdminOnly(unittest.IsolatedAsyncioTestCase):
    async def test_solo_crea_usuario_admin(self):
        superadmin_role = CoreRole(id=1, name="superadmin", description="Superadmin")
        db = MagicMock()
        db.execute = AsyncMock(
            side_effect=[
                _Result([]),  # should_run -> core_users vacía
                _Result([superadmin_role]),  # roles existentes
            ]
        )
        db.add = MagicMock()
        db.commit = AsyncMock()

        seeder = UserSeeder(db)
        created = await seeder.run()

        self.assertEqual(len(created), 1)
        admin = created[0]
        self.assertEqual(admin.email, "admin@siga.edu")
        self.assertTrue(admin.is_superuser)
        self.assertEqual([r.name for r in admin.roles], ["superadmin"])
        db.commit.assert_awaited_once()


if __name__ == "__main__":
    unittest.main()
