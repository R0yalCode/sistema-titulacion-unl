"""Catálogo de banners de «Mi perfil» (N1).

Solo identificadores: el gráfico vive en el frontend
(`src/assets/banners/`). La cadena vacía significa "sin accesorio": el
banner institucional sin decoración.
"""

BANNERS_PERFIL: tuple[tuple[str, str], ...] = (("graduacion", "Graduación"),)

IDS_BANNERS = frozenset(identificador for identificador, _ in BANNERS_PERFIL)
SIN_BANNER = ""
