"""Pruebas del servicio de validación y normalización de fotografías (P3)."""

import io

import pytest
from PIL import Image

from apps.authentication.services import foto_perfil
from apps.authentication.services.foto_perfil import (
    FotoPerfilInvalida,
    validar_y_normalizar,
)


def _imagen(
    formato: str, tamanio=(300, 200), modo="RGB", exif: bytes | None = None, **opciones
) -> bytes:
    imagen = Image.new(
        modo, tamanio, (20, 120, 200) if modo == "RGB" else (20, 120, 200, 128)
    )
    salida = io.BytesIO()
    if exif is not None:
        opciones["exif"] = exif
    imagen.save(salida, format=formato, **opciones)
    return salida.getvalue()


def _exif_con_gps_y_autor() -> bytes:
    exif = Image.Exif()
    exif[0x013B] = "Autor de prueba"  # Artist
    exif[0x0112] = 6  # Orientation: rotar 90°
    exif[0x8825] = {1: "N", 2: (1.0, 2.0, 3.0)}  # GPSInfo
    return exif.tobytes()


def _abrir(normalizada) -> Image.Image:
    return Image.open(io.BytesIO(normalizada.contenido))


def _codigo(contenido: bytes, tipo: str | None) -> str:
    with pytest.raises(FotoPerfilInvalida) as excinfo:
        validar_y_normalizar(contenido, tipo)
    return excinfo.value.codigo


@pytest.mark.parametrize(
    ("formato", "tipo"),
    [("JPEG", "image/jpeg"), ("PNG", "image/png"), ("WEBP", "image/webp")],
)
def test_acepta_jpeg_png_y_webp_y_normaliza_a_webp_cuadrado(formato, tipo):
    resultado = validar_y_normalizar(_imagen(formato), tipo)

    imagen = _abrir(resultado)
    assert imagen.format == "WEBP"
    assert imagen.size == (foto_perfil.LADO_SALIDA, foto_perfil.LADO_SALIDA)
    assert imagen.mode == "RGB"
    assert resultado.tipo == "image/webp"


def test_el_nombre_lo_genera_el_servidor_y_es_unico():
    contenido = _imagen("PNG")
    primero = validar_y_normalizar(contenido, "image/png")
    segundo = validar_y_normalizar(contenido, "image/png")

    assert primero.nombre != segundo.nombre
    assert primero.nombre.endswith(".webp")
    assert len(primero.nombre) == len("0" * 32 + ".webp")


def test_elimina_exif_y_aplica_la_orientacion():
    contenido = _imagen("JPEG", tamanio=(400, 200), exif=_exif_con_gps_y_autor())
    assert Image.open(io.BytesIO(contenido)).getexif().get(0x013B) == "Autor de prueba"

    resultado = validar_y_normalizar(contenido, "image/jpeg")

    imagen = _abrir(resultado)
    assert dict(imagen.getexif()) == {}
    assert "exif" not in imagen.info
    assert "icc_profile" not in imagen.info
    assert "xmp" not in imagen.info
    assert b"Autor de prueba" not in resultado.contenido


def test_png_con_transparencia_se_aplana_sobre_blanco():
    resultado = validar_y_normalizar(_imagen("PNG", modo="RGBA"), "image/png")
    assert _abrir(resultado).mode == "RGB"


def test_rechaza_archivo_vacio():
    assert _codigo(b"", "image/png") == "foto_vacia"


def test_rechaza_archivo_superior_a_5_mb():
    contenido = _imagen("PNG") + b"\0" * foto_perfil.TAMANIO_MAXIMO
    assert _codigo(contenido, "image/png") == "foto_demasiado_grande"


@pytest.mark.parametrize(
    "contenido",
    [
        b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
        b"MZ\x90\x00\x03\x00\x00\x00ejecutable",
        b"\x7fELF\x02\x01\x01binario",
        b"GIF89a\x01\x00\x01\x00",
        b"%PDF-1.7\n",
    ],
    ids=["svg", "exe", "elf", "gif", "pdf"],
)
def test_rechaza_formatos_no_permitidos_aunque_declaren_tipo_de_imagen(contenido):
    assert _codigo(contenido, "image/png") == "formato_no_permitido"


def test_rechaza_extension_o_mime_falsos():
    # PNG real declarado como JPEG: el tipo declarado no coincide con la firma.
    assert _codigo(_imagen("PNG"), "image/jpeg") == "tipo_inconsistente"
    # MIME no permitido aunque el contenido sea una imagen válida.
    assert _codigo(_imagen("JPEG"), "image/svg+xml") == "tipo_inconsistente"
    assert _codigo(_imagen("JPEG"), None) == "tipo_inconsistente"


def test_rechaza_imagen_corrupta_o_truncada():
    completa = _imagen("PNG", tamanio=(300, 300))
    assert _codigo(completa[: len(completa) // 2], "image/png") == "imagen_corrupta"
    assert (
        _codigo(b"\xff\xd8\xff\xe0" + b"basura" * 20, "image/jpeg") == "imagen_corrupta"
    )


@pytest.mark.parametrize(
    "tamanio",
    [(40, 40), (1000, 32), (7000, 100)],
    ids=["diminuta", "demasiado_estrecha", "demasiado_larga"],
)
def test_rechaza_dimensiones_extremas(tamanio):
    assert (
        _codigo(_imagen("PNG", tamanio=tamanio), "image/png")
        == "dimensiones_no_validas"
    )


def test_rechaza_demasiados_pixeles_antes_de_decodificar(monkeypatch):
    monkeypatch.setattr(foto_perfil, "PIXELES_MAXIMOS", 100 * 100)
    assert (
        _codigo(_imagen("PNG", tamanio=(200, 200)), "image/png")
        == "dimensiones_no_validas"
    )


def test_imagen_animada_conserva_solo_el_primer_cuadro():
    cuadros = [
        Image.new("RGB", (100, 100), color) for color in ((255, 0, 0), (0, 0, 255))
    ]
    salida = io.BytesIO()
    cuadros[0].save(salida, format="WEBP", save_all=True, append_images=cuadros[1:])

    resultado = validar_y_normalizar(salida.getvalue(), "image/webp")

    imagen = _abrir(resultado)
    assert getattr(imagen, "n_frames", 1) == 1
    rojo, _, azul = imagen.getpixel((256, 256))
    assert rojo > azul
