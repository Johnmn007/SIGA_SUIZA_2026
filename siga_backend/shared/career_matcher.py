"""Normalización y resolución determinística de carreras por nombre.

Evita colisiones por IDs fijos heredados o coincidencias ambiguas por subcadenas
cuando las carreras se crean desde planes de estudio en cualquier orden.
"""
import unicodedata
from typing import Iterable, Optional, Tuple


# Equivalencias históricas entre fichas de admisión y el catálogo oficial.
ALIAS_CARRERAS = {
    "ASISTENCIA ADMINISTRATIVA": "GESTION ADMINISTRATIVA",
}


def normalizar_nombre_carrera(texto: Optional[str]) -> str:
    """Normaliza un nombre de carrera sin tildes, en mayúsculas y espacios colapsados."""
    crudo = " ".join(str(texto or "").strip().split())
    if not crudo:
        return ""
    sin_tildes = "".join(
        c for c in unicodedata.normalize("NFD", crudo) if unicodedata.category(c) != "Mn"
    )
    return sin_tildes.upper()


def extraer_nombre_carrera_metadata(metadata: Optional[dict]) -> str:
    """Extrae el nombre de carrera registrado en metadata_admision de un estudiante."""
    if not isinstance(metadata, dict):
        return ""
    for clave in (
        "PROGRAMA DE   ESTUDIOS",
        "PROGRAMA DE ESTUDIOS",
        "programa_nombre",
        "programa",
        "CARRERA",
    ):
        val = metadata.get(clave)
        if val is not None and str(val).strip():
            return str(val).strip()
    return ""


def resolver_programa_por_nombre(
    nombre_carrera: Optional[str],
    programas: Iterable[Tuple[int, str, Optional[str]]],
) -> Optional[int]:
    """Resuelve el ID de ``programas_estudio`` que corresponde a ``nombre_carrera``.

    Prioridad:
    1. Coincidencia exacta normalizada entre programas activos.
    2. Equivalencia conocida (p. ej. ASISTENCIA ADMINISTRATIVA -> GESTION ADMINISTRATIVA)
       cuando el nombre histórico no existe como carrera independiente.
    3. Subcadena más larga normalizada (mínimo 5 caracteres) para tolerar variantes menores.

    Ignora programas inactivos mientras existan programas activos, evitando asignar
    estudiantes a registros de prueba o desactivados.
    """
    query_norm = normalizar_nombre_carrera(nombre_carrera)
    if not query_norm:
        return None

    activos = []
    for prog_id, nombre, estado in programas:
        estado_norm = str(estado or "activo").strip().lower()
        if estado_norm == "inactivo":
            continue
        nombre_norm = normalizar_nombre_carrera(nombre)
        if nombre_norm:
            activos.append((int(prog_id), nombre_norm))

    if not activos:
        return None

    mapa_exacto = {nombre_norm: prog_id for prog_id, nombre_norm in activos}

    # 1. Coincidencia exacta
    if query_norm in mapa_exacto:
        return mapa_exacto[query_norm]

    # 2. Alias histórico (solo si no existe carrera propia con el nombre original)
    alias = ALIAS_CARRERAS.get(query_norm)
    if alias and alias in mapa_exacto:
        return mapa_exacto[alias]

    # 3. Subcadena más larga (mayor especificidad primero)
    ordenados = sorted(activos, key=lambda item: len(item[1]), reverse=True)
    for prog_id, nombre_norm in ordenados:
        if len(nombre_norm) >= 5 and (nombre_norm in query_norm or query_norm in nombre_norm):
            return prog_id

    return None
