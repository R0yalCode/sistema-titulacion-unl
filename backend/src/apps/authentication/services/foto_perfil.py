"""Validación y normalización de fotografías de perfil (P3, perfil y avatar).

La validación del navegador es solo complementaria: aquí se decide si una
imagen se acepta. Reglas:

- Formatos: JPEG, PNG y WebP. Se comprueba la **firma** (bytes mágicos) del
  contenido, el tipo MIME declarado y el formato que detecta Pillow; los
  tres deben coincidir. SVG, GIF, ejecutables y el resto se rechazan.
- Tamaño: entre 1 byte y `TAMANIO_MAXIMO` (5 MB).
- Dimensiones: lado mínimo `LADO_MINIMO`, lado máximo `LADO_MAXIMO` y como
  mucho `PIXELES_MAXIMOS` (se comprueban **antes** de decodificar, contra
  imágenes "bomba" de descompresión).
- Decodificación completa: una imagen truncada o corrupta se rechaza.

La normalización produce siempre un WebP cuadrado de `LADO_SALIDA` px:
orientación EXIF aplicada, recorte centrado, sin canal alfa, **sin
metadatos** (EXIF, XMP, ICC) y con un nombre de archivo generado aquí, nunca
el del usuario. Re-codificar desde los píxeles garantiza que el resultado
no conserva contenido activo ni datos añadidos al archivo original.

Módulo sin modelos ni vistas (dominio de la capa de servicios).
"""

from __future__ import annotations

import io
import uuid
import warnings
from dataclasses import dataclass

from PIL import Image, ImageOps, UnidentifiedImageError

TAMANIO_MAXIMO = 5 * 1024 * 1024
LADO_MINIMO = 64
LADO_MAXIMO = 6000
PIXELES_MAXIMOS = 24_000_000
LADO_SALIDA = 512
CALIDAD_WEBP = 85
EXTENSION_SALIDA = "webp"
TIPO_SALIDA = "image/webp"

#: Formato de Pillow → tipos MIME aceptados para ese formato.
_MIME_POR_FORMATO = {
    "JPEG": {"image/jpeg", "image/jpg", "image/pjpeg"},
    "PNG": {"image/png"},
    "WEBP": {"image/webp"},
}


class FotoPerfilInvalida(ValueError):
    """Imagen rechazada. `codigo` es estable para el cliente."""

    def __init__(self, codigo: str, mensaje: str):
        super().__init__(mensaje)
        self.codigo = codigo
        self.mensaje = mensaje


@dataclass(frozen=True)
class FotoNormalizada:
    contenido: bytes
    nombre: str
    tipo: str = TIPO_SALIDA
    lado: int = LADO_SALIDA


def formato_por_firma(cabecera: bytes) -> str | None:
    """Formato según los bytes mágicos, o `None` si no es uno permitido."""
    if cabecera.startswith(b"\xff\xd8\xff"):
        return "JPEG"
    if cabecera.startswith(b"\x89PNG\r\n\x1a\n"):
        return "PNG"
    if len(cabecera) >= 12 and cabecera[:4] == b"RIFF" and cabecera[8:12] == b"WEBP":
        return "WEBP"
    return None


def _error(codigo: str, mensaje: str) -> FotoPerfilInvalida:
    return FotoPerfilInvalida(codigo, mensaje)


def validar_y_normalizar(
    contenido: bytes, tipo_declarado: str | None
) -> FotoNormalizada:
    """Valida la fotografía y la devuelve normalizada, o lanza `FotoPerfilInvalida`."""
    if not contenido:
        raise _error("foto_vacia", "El archivo está vacío.")
    if len(contenido) > TAMANIO_MAXIMO:
        raise _error(
            "foto_demasiado_grande", "La fotografía supera el tamaño máximo de 5 MB."
        )

    formato = formato_por_firma(contenido[:16])
    if formato is None:
        raise _error(
            "formato_no_permitido",
            "Formato no permitido. Use una fotografía JPEG, PNG o WebP.",
        )
    tipo = (tipo_declarado or "").split(";")[0].strip().lower()
    if tipo not in _MIME_POR_FORMATO[formato]:
        raise _error(
            "tipo_inconsistente",
            "El tipo del archivo no coincide con su contenido.",
        )

    try:
        with warnings.catch_warnings():
            # DecompressionBombWarning se trata como error, no como aviso.
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            imagen = Image.open(io.BytesIO(contenido), formats=[formato])
            if imagen.format != formato:
                raise _error(
                    "tipo_inconsistente",
                    "El tipo del archivo no coincide con su contenido.",
                )
            ancho, alto = imagen.size
            if min(ancho, alto) < LADO_MINIMO:
                raise _error(
                    "dimensiones_no_validas",
                    f"La fotografía debe medir al menos {LADO_MINIMO} × {LADO_MINIMO} "
                    "píxeles.",
                )
            if max(ancho, alto) > LADO_MAXIMO or ancho * alto > PIXELES_MAXIMOS:
                raise _error(
                    "dimensiones_no_validas",
                    f"La fotografía no puede superar {LADO_MAXIMO} píxeles por lado.",
                )
            # Imágenes animadas: solo el primer cuadro.
            imagen.seek(0)
            imagen.load()
    except FotoPerfilInvalida:
        raise
    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
        OSError,
        SyntaxError,
        ValueError,
        EOFError,
    ) as exc:
        raise _error(
            "imagen_corrupta",
            "No se pudo leer la imagen: el archivo está dañado o incompleto.",
        ) from exc

    imagen = ImageOps.exif_transpose(imagen)
    imagen = _sin_transparencia(imagen)
    # Recorte cuadrado centrado y escalado al lado de salida en un solo paso.
    imagen = ImageOps.fit(
        imagen,
        (LADO_SALIDA, LADO_SALIDA),
        method=Image.Resampling.LANCZOS,
        centering=(0.5, 0.5),
    )

    salida = io.BytesIO()
    # Sin exif/icc_profile/xmp: el archivo resultante no lleva metadatos.
    imagen.save(salida, format="WEBP", quality=CALIDAD_WEBP, method=4)
    return FotoNormalizada(
        contenido=salida.getvalue(), nombre=f"{uuid.uuid4().hex}.{EXTENSION_SALIDA}"
    )


def _sin_transparencia(imagen: Image.Image) -> Image.Image:
    """RGB sobre fondo blanco (las fotos de perfil se muestran en un círculo)."""
    if imagen.mode in ("RGBA", "LA") or (
        imagen.mode == "P" and "transparency" in imagen.info
    ):
        rgba = imagen.convert("RGBA")
        fondo = Image.new("RGB", rgba.size, (255, 255, 255))
        fondo.paste(rgba, mask=rgba.getchannel("A"))
        return fondo
    return imagen.convert("RGB")
