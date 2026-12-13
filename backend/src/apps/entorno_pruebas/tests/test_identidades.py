"""`--identidades`: nombres propios desde un archivo local, coherentes en todo."""

import json

import pytest
from django.core.management import CommandError
from pypdf import PdfReader

from apps.authentication.adapters.models import User
from apps.entorno_pruebas import dataset
from apps.entorno_pruebas.tests.conftest import ejecutar_seed, usuarios_del_dataset
from apps.mensajeria.adapters.models import MensajeInterno
from apps.peticiones.adapters.models import DocumentoEntregado
from core.adapters.local_storage import raiz_privada

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def media(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    settings.PRIVATE_MEDIA_ROOT = tmp_path / "private"


@pytest.fixture
def archivo(tmp_path):
    """Escribe el JSON con identidades generadas y los cambios que se indiquen."""

    def escribir(**cambios):
        datos = {}
        for persona in dataset.personas():
            usuario = f"{dataset.USUARIO_ROL[persona.rol]}.x{persona.letra.lower()}"
            datos.setdefault(persona.rol, {})[persona.letra] = {
                "nombres": f"Íñigo {persona.letra}",
                "apellidos": f"Muñoz {dataset.USUARIO_ROL[persona.rol]}",
                "usuario": usuario,
            }
        datos["ESTUDIANTE"]["B"].update(cambios)
        ruta = tmp_path / "identidades.json"
        ruta.write_text(json.dumps(datos), encoding="utf-8")
        return str(ruta)

    return escribir


def test_nombre_correo_y_documentos_coinciden(roles, clave_dataset, archivo, settings):
    settings.INSTITUTIONAL_EMAIL_DOMAIN = "unl.edu.ec"
    ejecutar_seed("--identidades", archivo())

    cuentas = usuarios_del_dataset()
    assert len(cuentas) == 26
    assert all(u.email == f"{u.username}@unl.edu.ec" for _, u in cuentas)
    documentos = DocumentoEntregado.objects.select_related(
        "peticion__expediente__estudiante"
    )
    assert documentos.count() == 33
    for documento in documentos:
        estudiante = documento.peticion.expediente.estudiante
        letra = estudiante.first_name[-1].lower()
        assert documento.nombre_original.endswith(
            f"-inigo-{letra}-munoz-estudiante.pdf"
        )
        lector = PdfReader(raiz_privada() / documento.archivo_path)
        texto = " ".join(" ".join(p.extract_text().split()) for p in lector.pages)
        assert estudiante.get_full_name() in texto
        assert estudiante.cedula in texto
        assert "de Prueba" not in texto


def test_mensajes_iniciales_quedan_sin_leer(dataset_creado):
    assert {
        (m.remitente.get_roles()[0], m.destinatario.get_roles()[0], m.leido_en)
        for m in MensajeInterno.objects.all()
    } == {
        ("ESTUDIANTE", "SECRETARIA_CARRERA", None),
        ("SECRETARIO_ABOGADO", "ANALISTA_APOYO", None),
    }


@pytest.mark.parametrize(
    "cambios, motivo",
    [
        ({"apellidos": " "}, "faltan nombres"),
        ({"usuario": "estudiante_1"}, "nombre.apellido"),
        ({"usuario": "estudiante.xa"}, "repetido"),
    ],
)
def test_rechaza_un_archivo_incorrecto(roles, clave_dataset, archivo, cambios, motivo):
    with pytest.raises(CommandError, match=motivo):
        ejecutar_seed("--identidades", archivo(**cambios))
    assert not User.objects.exists()


def test_rechaza_un_archivo_que_no_existe(roles, clave_dataset):
    with pytest.raises(CommandError, match="No se pudo leer"):
        ejecutar_seed("--identidades", "/no/existe.json")


def test_no_reutiliza_una_cuenta_que_ya_existe(roles, clave_dataset, archivo):
    User.objects.create_user(
        username="estudiante.xb", email="otra@unl.edu.ec", password="x"
    )
    with pytest.raises(CommandError, match="Ya existe una cuenta"):
        ejecutar_seed("--identidades", archivo())
    assert User.objects.count() == 1
