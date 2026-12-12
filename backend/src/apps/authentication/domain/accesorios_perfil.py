"""Catálogo de accesorios del avatar (P4/P5; reducido en C1).

Solo identificadores: el gráfico vive en el frontend
(`src/assets/accesorios/`). La cadena vacía significa "sin accesorio". Los
accesorios temáticos anteriores se retiraron: no se aceptan y la migración
`0008` convirtió los que estuvieran guardados a "sin accesorio".
"""

ACCESORIOS_PERFIL: tuple[tuple[str, str], ...] = (("graduacion", "Graduación"),)

IDS_ACCESORIOS = frozenset(identificador for identificador, _ in ACCESORIOS_PERFIL)
SIN_ACCESORIO = ""
