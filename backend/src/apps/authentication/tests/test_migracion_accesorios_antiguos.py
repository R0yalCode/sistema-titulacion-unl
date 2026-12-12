"""Migración 0008: los accesorios retirados pasan a «sin accesorio» (C2)."""

import pytest
from django.db import connection
from django.db.migrations.executor import MigrationExecutor

ANTES = [("authentication", "0007_perfil_banner")]
DESPUES = [("authentication", "0008_retirar_accesorios_antiguos")]
RETIRADOS = (
    "navidad",
    "halloween",
    "cupido",
    "cumpleanos",
    "anio_nuevo",
    "corona",
    "academico",
    "san_patricio",
    "divertido",
)


def _migrar(destino):
    MigrationExecutor(connection).migrate(destino)
    return (
        MigrationExecutor(connection)
        .loader.project_state(destino)
        .apps.get_model("authentication", "User")
    )


def _filas(modelo):
    return {fila["username"]: fila for fila in modelo.objects.values()}


@pytest.mark.django_db(transaction=True)
def test_convierte_los_nueve_sin_tocar_nada_mas_y_se_puede_revertir():
    hojas = MigrationExecutor(connection).loader.graph.leaf_nodes()
    try:
        modelo = _migrar(ANTES)
        for numero, valor in enumerate((*RETIRADOS, "graduacion", "")):
            modelo.objects.create(
                username=f"u_{valor or 'ninguno'}",
                email=f"u{numero}@unl.edu.ec",
                first_name="Nombre",
                last_name="Apellido",
                cedula=f"11000002{numero:02d}",
                password="hash-intacto",
                accesorio_perfil=valor,
                banner_perfil="graduacion",
                foto_perfil=f"perfiles/{numero}.webp",
                foto_perfil_version=numero,
            )
        previas = _filas(modelo)

        migradas = _filas(_migrar(DESPUES))

        assert len(migradas) == len(previas)
        esperadas = {
            usuario: {
                **fila,
                "accesorio_perfil": ("graduacion" if usuario == "u_graduacion" else ""),
            }
            for usuario, fila in previas.items()
        }
        # Igualdad completa: ningún otro campo de ninguna cuenta cambia.
        assert migradas == esperadas

        # Vuelta atrás: el esquema regresa y las cuentas se conservan.
        assert _filas(_migrar(ANTES)) == esperadas
    finally:
        MigrationExecutor(connection).migrate(hojas)
