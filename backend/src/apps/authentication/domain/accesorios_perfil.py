"""Catálogo de accesorios temáticos del avatar (P4/P5).

Solo identificadores: los recursos gráficos viven en el frontend
(`src/assets/accesorios/`). El usuario elige uno libremente, en cualquier
fecha: no hay cambio automático ni restricción por temporada. La cadena
vacía significa "sin accesorio".
"""

ACCESORIOS_PERFIL: tuple[tuple[str, str], ...] = (
    ("graduacion", "Graduación"),
    ("navidad", "Navidad"),
    ("halloween", "Halloween"),
    ("cupido", "Cupido"),
    ("cumpleanos", "Cumpleaños"),
    ("anio_nuevo", "Año nuevo"),
    ("corona", "Corona"),
    ("academico", "Académico"),
    ("san_patricio", "San Patricio"),
    ("divertido", "Divertido"),
)

IDS_ACCESORIOS = frozenset(identificador for identificador, _ in ACCESORIOS_PERFIL)
SIN_ACCESORIO = ""
