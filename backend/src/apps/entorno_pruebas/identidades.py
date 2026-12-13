"""Nombres y usuarios del dataset leídos de un archivo local, fuera de Git.

El repositorio es público: una lista de nombres creíbles con correos del dominio
institucional no se versiona. El archivo asigna una identidad ficticia a cada
cuenta, por rol y letra:

    {"ESTUDIANTE": {"A": {"nombres": "…", "apellidos": "…", "usuario": "nombre.apellido"}}}
"""

import json
import re
from dataclasses import replace
from pathlib import Path

from apps.entorno_pruebas import dataset

USUARIO = re.compile(r"^[a-z]+\.[a-z]+$")


class IdentidadesInvalidas(Exception):
    """El archivo no define una identidad correcta para cada cuenta."""


def aplicar(ruta: str) -> list[dataset.Persona]:
    """Las personas del dataset con la identidad que les da el archivo."""
    try:
        datos = json.loads(Path(ruta).read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        raise IdentidadesInvalidas(f"No se pudo leer {ruta}: {error}") from None

    personas, errores, usados = [], [], set()
    for persona in dataset.personas():
        cuenta = f"{persona.rol} {persona.letra}"
        identidad = (datos.get(persona.rol) or {}).get(persona.letra) or {}
        nombres, apellidos, usuario = (
            str(identidad.get(campo, "")).strip()
            for campo in ("nombres", "apellidos", "usuario")
        )
        if not nombres or not apellidos:
            errores.append(f"{cuenta}: faltan nombres o apellidos")
        elif not USUARIO.match(usuario):
            errores.append(f"{cuenta}: el usuario debe ser nombre.apellido")
        elif usuario in usados:
            errores.append(f"{cuenta}: el usuario {usuario} está repetido")
        usados.add(usuario)
        personas.append(
            replace(persona, identidad=(nombres, apellidos), usuario=usuario)
        )
    if errores:
        raise IdentidadesInvalidas("; ".join(errores))
    return personas
