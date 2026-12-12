"""Almacenamiento privado de fotografías de perfil (P4).

Reutiliza la raíz privada de documentos (`PRIVATE_MEDIA_ROOT` o
`MEDIA_ROOT/private`), fuera de la carpeta pública: nginx no sirve
`/media/` y la fotografía solo se entrega por la API a su propietario.
Estructura: `perfiles/<uuid>.webp` (nombre generado por el servidor).
"""

from __future__ import annotations

import contextlib
import os
import tempfile
from pathlib import Path

from django.conf import settings

SUBCARPETA = "perfiles"


class RutaFotoNoValida(ValueError):
    """La ruta guardada no pertenece a la carpeta de fotografías."""


class AlmacenFotosPerfil:
    def __init__(self, raiz: Path | str | None = None):
        if raiz is None:
            raiz = (
                getattr(settings, "PRIVATE_MEDIA_ROOT", None)
                or Path(settings.MEDIA_ROOT) / "private"
            )
        self.raiz = Path(raiz)
        self.carpeta = self.raiz / SUBCARPETA

    def _absoluta(self, relativa: str) -> Path:
        destino = (self.raiz / relativa).resolve()
        carpeta = self.carpeta.resolve()
        # Defensa en profundidad contra rutas manipuladas ("../").
        if destino.parent != carpeta:
            raise RutaFotoNoValida(relativa)
        return destino

    def guardar(self, nombre: str, contenido: bytes) -> str:
        """Escribe de forma atómica y sin sobrescribir; devuelve la ruta relativa."""
        relativa = f"{SUBCARPETA}/{nombre}"
        destino = self._absoluta(relativa)
        self.carpeta.mkdir(parents=True, exist_ok=True)
        descriptor, temporal = tempfile.mkstemp(prefix=".tmp-", dir=self.carpeta)
        try:
            with os.fdopen(descriptor, "wb") as salida:
                salida.write(contenido)
                salida.flush()
                os.fsync(salida.fileno())
            os.link(temporal, destino)  # falla si ya existe: nunca sobrescribe
        finally:
            with contextlib.suppress(FileNotFoundError):
                os.unlink(temporal)
        return relativa

    def abrir(self, relativa: str):
        return open(
            self._absoluta(relativa), "rb"
        )  # noqa: SIM115 (lo cierra FileResponse)

    def existe(self, relativa: str) -> bool:
        try:
            return self._absoluta(relativa).is_file()
        except RutaFotoNoValida:
            return False

    def eliminar(self, relativa: str) -> None:
        if not relativa:
            return
        with contextlib.suppress(FileNotFoundError, RutaFotoNoValida):
            self._absoluta(relativa).unlink()
