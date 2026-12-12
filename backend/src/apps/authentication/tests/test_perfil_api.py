"""Pruebas de la API del perfil personalizable (P4).

El almacenamiento privado se aísla por prueba (conftest raíz): ninguna
prueba escribe en `src/media/`.
"""

import io
import re
from pathlib import Path

import pytest
from django.conf import settings
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from PIL import Image
from rest_framework.test import APIClient

from apps.authentication.adapters.models import Role, User, UserRole
from apps.authentication.domain.accesorios_perfil import IDS_ACCESORIOS
from apps.authentication.services import foto_perfil

URL = "/api/v1/auth/perfil/"
URL_FOTO = "/api/v1/auth/perfil/foto/"
ROLES = (
    "ESTUDIANTE",
    "SECRETARIA_CARRERA",
    "SECRETARIO_ABOGADO",
    "ANALISTA_APOYO",
    "DECANO",
    "DIRECTOR_CARRERA",
    "ADMINISTRADOR",
)


@pytest.fixture(autouse=True)
def _sin_throttle_acumulado():
    cache.clear()
    yield
    cache.clear()


def _usuario(nombre: str, rol: str | None = "ESTUDIANTE", **extra) -> User:
    usuario = User.objects.create_user(
        username=nombre,
        password="clave-de-prueba-2026",
        email=f"{nombre}@unl.edu.ec",
        first_name=extra.pop("first_name", "Ana María"),
        last_name=extra.pop("last_name", "Pérez López"),
        cedula=extra.pop("cedula", "1100000001"),
        **extra,
    )
    if rol:
        role, _ = Role.objects.get_or_create(name=rol)
        UserRole.objects.create(user=usuario, role=role)
    return usuario


def _cliente(usuario: User | None) -> APIClient:
    cliente = APIClient()
    if usuario is not None:
        cliente.force_authenticate(usuario)
    return cliente


def _imagen(formato="JPEG", tamanio=(400, 300), exif: bytes | None = None) -> bytes:
    salida = io.BytesIO()
    opciones = {"exif": exif} if exif is not None else {}
    Image.new("RGB", tamanio, (200, 30, 30)).save(salida, format=formato, **opciones)
    return salida.getvalue()


def _subir(cliente, contenido: bytes, tipo: str, nombre="foto.jpg"):
    archivo = SimpleUploadedFile(nombre, contenido, content_type=tipo)
    return cliente.put(URL_FOTO, {"foto": archivo}, format="multipart")


def _carpeta() -> Path:
    return Path(settings.PRIVATE_MEDIA_ROOT) / "perfiles"


# --- Datos del perfil y accesorio ------------------------------------------


@pytest.mark.django_db
def test_devuelve_solo_los_datos_del_usuario_autenticado():
    usuario = _usuario("ana")
    _usuario("otro", first_name="Otra", cedula="1100000002")

    respuesta = _cliente(usuario).get(URL)

    assert respuesta.status_code == 200
    assert respuesta.json() == {
        "id": str(usuario.id),
        "nombre_completo": "Ana María Pérez López",
        "nombres": "Ana María",
        "apellidos": "Pérez López",
        "email": "ana@unl.edu.ec",
        "cedula": "1100000001",
        "roles": ["ESTUDIANTE"],
        "accesorio": None,
        "banner": None,
        "foto": None,
    }


@pytest.mark.django_db
@pytest.mark.parametrize("rol", ROLES)
def test_todos_los_roles_acceden_a_su_perfil(rol):
    assert _cliente(_usuario(f"u_{rol.lower()}", rol)).get(URL).status_code == 200


@pytest.mark.django_db
def test_sin_sesion_401_y_sin_rol_403():
    assert _cliente(None).get(URL).status_code == 401
    assert _cliente(None).put(URL_FOTO, {}, format="multipart").status_code == 401
    sin_rol = _usuario("sinrol", rol=None)
    assert _cliente(sin_rol).get(URL).status_code == 403
    assert _cliente(sin_rol).get(URL_FOTO).status_code == 403


@pytest.mark.django_db
@pytest.mark.parametrize("accesorio", sorted(IDS_ACCESORIOS))
def test_guarda_cada_uno_de_los_diez_accesorios(accesorio):
    usuario = _usuario("acc")

    respuesta = _cliente(usuario).patch(URL, {"accesorio": accesorio}, format="json")

    assert respuesta.status_code == 200
    assert respuesta.json()["accesorio"] == accesorio
    usuario.refresh_from_db()
    assert usuario.accesorio_perfil == accesorio


@pytest.mark.django_db
def test_catalogo_tiene_exactamente_diez_accesorios():
    assert len(IDS_ACCESORIOS) == 10


@pytest.mark.django_db
def test_cambiar_y_quitar_accesorio_persiste_entre_sesiones():
    usuario = _usuario("persist")
    _cliente(usuario).patch(URL, {"accesorio": "corona"}, format="json")
    _cliente(usuario).patch(URL, {"accesorio": "navidad"}, format="json")

    # Una sesión nueva (otro cliente) ve la última selección guardada.
    otra_sesion = _cliente(User.objects.get(pk=usuario.pk))
    assert otra_sesion.get(URL).json()["accesorio"] == "navidad"

    assert (
        otra_sesion.patch(URL, {"accesorio": None}, format="json").json()["accesorio"]
        is None
    )
    assert (
        _cliente(User.objects.get(pk=usuario.pk)).get(URL).json()["accesorio"] is None
    )


@pytest.mark.django_db
def test_accesorio_inexistente_400_y_no_cambia_nada():
    usuario = _usuario("malo")
    _cliente(usuario).patch(URL, {"accesorio": "corona"}, format="json")

    respuesta = _cliente(usuario).patch(URL, {"accesorio": "<script>"}, format="json")

    assert respuesta.status_code == 400
    assert respuesta.json()["code"] == "accesorio_no_valido"
    usuario.refresh_from_db()
    assert usuario.accesorio_perfil == "corona"


@pytest.mark.django_db
def test_los_datos_institucionales_no_son_editables():
    usuario = _usuario("inst")

    _cliente(usuario).patch(
        URL,
        {
            "accesorio": "corona",
            "email": "otro@unl.edu.ec",
            "cedula": "9999999999",
            "roles": ["ADMINISTRADOR"],
        },
        format="json",
    )

    usuario.refresh_from_db()
    assert usuario.email == "inst@unl.edu.ec"
    assert usuario.cedula == "1100000001"
    assert usuario.get_roles() == ["ESTUDIANTE"]


# --- Banner (N1) --------------------------------------------------------------


@pytest.mark.django_db
def test_banner_se_guarda_se_quita_y_persiste_sin_tocar_el_accesorio():
    usuario = _usuario("banner")
    _cliente(usuario).patch(URL, {"accesorio": "graduacion"}, format="json")

    respuesta = _cliente(usuario).patch(URL, {"banner": "graduacion"}, format="json")

    assert respuesta.status_code == 200
    otra_sesion = _cliente(User.objects.get(pk=usuario.pk))
    datos = otra_sesion.get(URL).json()
    assert (datos["accesorio"], datos["banner"]) == ("graduacion", "graduacion")
    datos = otra_sesion.patch(URL, {"banner": None}, format="json").json()
    assert (datos["accesorio"], datos["banner"]) == ("graduacion", None)


@pytest.mark.django_db
def test_accesorio_y_banner_en_una_sola_peticion_todo_o_nada():
    usuario = _usuario("ambos")

    invalida = _cliente(usuario).patch(
        URL, {"accesorio": "graduacion", "banner": "navidad"}, format="json"
    )

    assert invalida.status_code == 400
    assert invalida.json()["code"] == "banner_no_valido"
    usuario.refresh_from_db()
    assert (usuario.accesorio_perfil, usuario.banner_perfil) == ("", "")

    valida = _cliente(usuario).patch(
        URL, {"accesorio": "graduacion", "banner": "graduacion"}, format="json"
    )
    assert valida.status_code == 200
    usuario.refresh_from_db()
    assert usuario.accesorio_perfil == usuario.banner_perfil == "graduacion"


@pytest.mark.django_db
def test_patch_sin_accesorio_ni_banner_400():
    assert _cliente(_usuario("vacio")).patch(URL, {}, format="json").status_code == 400


# --- Fotografía --------------------------------------------------------------


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("formato", "tipo", "nombre"),
    [
        ("JPEG", "image/jpeg", "mi foto.jpg"),
        ("PNG", "image/png", "../../x.png"),
        ("WEBP", "image/webp", "selfie.webp"),
    ],
)
def test_sube_jpeg_png_webp_y_entrega_webp_normalizado(
    formato, tipo, nombre, django_capture_on_commit_callbacks
):
    usuario = _usuario("foto")
    cliente = _cliente(usuario)

    respuesta = _subir(cliente, _imagen(formato), tipo, nombre)

    assert respuesta.status_code == 200, respuesta.json()
    assert respuesta.json()["foto"] == {"version": 1, "url": f"{URL_FOTO}?v=1"}
    archivos = list(_carpeta().iterdir())
    assert len(archivos) == 1
    assert archivos[0].suffix == ".webp"
    # El nombre lo genera el servidor (UUID): nunca el del usuario.
    assert re.fullmatch(r"[0-9a-f]{32}\.webp", archivos[0].name)

    imagen = cliente.get(URL_FOTO)
    assert imagen.status_code == 200
    assert imagen["Content-Type"] == "image/webp"
    assert imagen["X-Content-Type-Options"] == "nosniff"
    assert "sandbox" in imagen["Content-Security-Policy"]
    assert imagen["Cache-Control"].startswith("private")
    decodificada = Image.open(io.BytesIO(b"".join(imagen.streaming_content)))
    assert decodificada.format == "WEBP"
    assert decodificada.size == (foto_perfil.LADO_SALIDA, foto_perfil.LADO_SALIDA)


@pytest.mark.django_db
def test_la_foto_guardada_no_conserva_exif():
    exif = Image.Exif()
    exif[0x013B] = "Autor privado"
    exif[0x8825] = {1: "S", 2: (4.0, 0.0, 0.0)}
    usuario = _usuario("exif")
    cliente = _cliente(usuario)
    _subir(cliente, _imagen("JPEG", exif=exif.tobytes()), "image/jpeg")

    contenido = b"".join(cliente.get(URL_FOTO).streaming_content)

    assert b"Autor privado" not in contenido
    assert dict(Image.open(io.BytesIO(contenido)).getexif()) == {}


@pytest.mark.django_db
def test_cambiar_la_foto_borra_la_anterior_y_sube_la_version(
    django_capture_on_commit_callbacks,
):
    usuario = _usuario("cambio")
    cliente = _cliente(usuario)
    with django_capture_on_commit_callbacks(execute=True):
        _subir(cliente, _imagen("JPEG"), "image/jpeg")
    primera = next(_carpeta().iterdir())

    with django_capture_on_commit_callbacks(execute=True):
        respuesta = _subir(cliente, _imagen("PNG"), "image/png", "otra.png")

    assert respuesta.json()["foto"]["version"] == 2
    archivos = list(_carpeta().iterdir())
    assert len(archivos) == 1
    assert archivos[0] != primera


@pytest.mark.django_db
def test_quitar_la_foto(django_capture_on_commit_callbacks):
    usuario = _usuario("quitar")
    cliente = _cliente(usuario)
    with django_capture_on_commit_callbacks(execute=True):
        _subir(cliente, _imagen("JPEG"), "image/jpeg")

    with django_capture_on_commit_callbacks(execute=True):
        respuesta = cliente.delete(URL_FOTO)

    assert respuesta.status_code == 200
    assert respuesta.json()["foto"] is None
    assert list(_carpeta().iterdir()) == []
    assert cliente.get(URL_FOTO).status_code == 404


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("contenido", "tipo", "nombre", "codigo"),
    [
        (b"", "image/png", "vacia.png", "foto_vacia"),
        (
            b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
            "image/png",
            "falsa.png",
            "formato_no_permitido",
        ),
        (b"MZ\x90\x00ejecutable", "image/jpeg", "virus.jpg", "formato_no_permitido"),
        (None, "image/jpeg", "png-como-jpg.jpg", "tipo_inconsistente"),
        (
            b"\xff\xd8\xff\xe0" + b"corrupta" * 50,
            "image/jpeg",
            "rota.jpg",
            "imagen_corrupta",
        ),
        ("pequena", "image/png", "p.png", "dimensiones_no_validas"),
    ],
    ids=["vacia", "svg", "exe", "mime_falso", "corrupta", "dimensiones"],
)
def test_rechaza_fotos_no_validas_sin_guardar_nada(contenido, tipo, nombre, codigo):
    if contenido is None:
        contenido = _imagen("PNG")
    elif contenido == "pequena":
        contenido = _imagen("PNG", tamanio=(30, 30))
    usuario = _usuario("rechazo")

    respuesta = _subir(_cliente(usuario), contenido, tipo, nombre)

    assert respuesta.status_code == 400
    assert respuesta.json()["code"] == codigo
    usuario.refresh_from_db()
    assert usuario.foto_perfil == ""
    assert not _carpeta().exists() or list(_carpeta().iterdir()) == []


@pytest.mark.django_db
def test_rechaza_foto_superior_a_5_mb_y_peticion_sin_archivo():
    usuario = _usuario("grande")
    cliente = _cliente(usuario)

    grande = _subir(cliente, _imagen("PNG") + b"\0" * (5 * 1024 * 1024), "image/png")
    sin_archivo = cliente.put(URL_FOTO, {}, format="multipart")

    assert grande.status_code == 400
    assert grande.json()["code"] == "foto_demasiado_grande"
    assert sin_archivo.status_code == 400
    assert sin_archivo.json()["code"] == "foto_requerida"


@pytest.mark.django_db
def test_nadie_puede_ver_ni_modificar_la_foto_de_otro_usuario(
    django_capture_on_commit_callbacks,
):
    duena = _usuario("duena")
    intrusa = _usuario("intrusa", rol="ADMINISTRADOR", cedula="1100000009")
    with django_capture_on_commit_callbacks(execute=True):
        _subir(_cliente(duena), _imagen("JPEG"), "image/jpeg")
    foto_original = User.objects.get(pk=duena.pk).foto_perfil

    cliente = _cliente(intrusa)
    # No existe ninguna ruta con identificador: los parámetros se ignoran y la
    # operación se aplica siempre a la cuenta autenticada.
    assert cliente.get(f"{URL_FOTO}?usuario={duena.id}").status_code == 404
    assert cliente.get(f"{URL_FOTO}{duena.id}/").status_code == 404
    with django_capture_on_commit_callbacks(execute=True):
        cliente.delete(f"{URL_FOTO}?usuario={duena.id}")
        _subir(cliente, _imagen("PNG"), "image/png")

    duena.refresh_from_db()
    assert duena.foto_perfil == foto_original
    assert (Path(settings.PRIVATE_MEDIA_ROOT) / foto_original).is_file()
    assert User.objects.get(pk=intrusa.pk).foto_perfil != foto_original


@pytest.mark.django_db
def test_ruta_de_foto_manipulada_en_bd_no_sale_de_la_carpeta(tmp_path):
    secreto = Path(settings.PRIVATE_MEDIA_ROOT) / "expedientes" / "secreto.pdf"
    secreto.parent.mkdir(parents=True)
    secreto.write_bytes(b"%PDF-1.7 privado")
    usuario = _usuario("traversal", foto_perfil="perfiles/../expedientes/secreto.pdf")

    assert _cliente(usuario).get(URL_FOTO).status_code == 404


# --- Migración ---------------------------------------------------------------


@pytest.mark.django_db(transaction=True)
def test_migracion_0006_conserva_usuarios_existentes_con_valores_por_defecto():
    anterior = [("authentication", "0005_retirar_rol_responsable_dependencia")]
    nueva = [("authentication", "0006_perfil_foto_accesorio")]
    ejecutor = MigrationExecutor(connection)
    hojas = ejecutor.loader.graph.leaf_nodes()
    try:
        ejecutor.migrate(anterior)
        modelo_antes = ejecutor.loader.project_state(anterior).apps.get_model(
            "authentication", "User"
        )
        modelo_antes.objects.create(
            username="previa",
            email="previa@unl.edu.ec",
            first_name="Previa",
            cedula="1100000099",
        )

        ejecutor = MigrationExecutor(connection)
        ejecutor.migrate(nueva)
        modelo = ejecutor.loader.project_state(nueva).apps.get_model(
            "authentication", "User"
        )
        previa = modelo.objects.get(username="previa")
        assert (previa.first_name, previa.email, previa.cedula) == (
            "Previa",
            "previa@unl.edu.ec",
            "1100000099",
        )
        assert (
            previa.foto_perfil,
            previa.foto_perfil_version,
            previa.accesorio_perfil,
        ) == ("", 0, "")
    finally:
        ejecutor = MigrationExecutor(connection)
        ejecutor.migrate(hojas)
