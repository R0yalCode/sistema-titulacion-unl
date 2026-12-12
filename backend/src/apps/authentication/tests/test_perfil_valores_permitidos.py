"""Accesorio y banner: solo «sin accesorio» y «graduación», por cualquier vía (C3)."""

import pytest
from django.contrib import admin
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.urls import get_resolver
from rest_framework.test import APIClient

from apps.authentication.adapters.models import Role, UserRole

URL = "/api/v1/auth/perfil/"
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
CAMPOS = ("accesorio", "banner")

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def _sin_throttle_acumulado():
    from django.core.cache import cache

    cache.clear()


@pytest.fixture
def usuario():
    cuenta = get_user_model().objects.create_user(
        username="valores",
        password="x",
        email="valores@unl.edu.ec",
        cedula="1100000301",
        accesorio_perfil="graduacion",
        banner_perfil="graduacion",
    )
    UserRole.objects.create(
        user=cuenta, role=Role.objects.get_or_create(name="ESTUDIANTE")[0]
    )
    return cuenta


@pytest.fixture
def cliente(usuario):
    cliente = APIClient()
    cliente.force_authenticate(usuario)
    return cliente


@pytest.mark.parametrize("campo", CAMPOS)
@pytest.mark.parametrize("valor", [*RETIRADOS, "GRADUACION", "graduacion,corona"])
def test_la_api_rechaza_todo_valor_retirado(cliente, usuario, campo, valor):
    respuesta = cliente.patch(URL, {campo: valor}, format="json")

    assert respuesta.status_code == 400
    assert respuesta.json()["code"] == f"{campo}_no_valido"
    usuario.refresh_from_db()
    assert usuario.accesorio_perfil == usuario.banner_perfil == "graduacion"


@pytest.mark.parametrize("campo", CAMPOS)
@pytest.mark.parametrize(
    ("valor", "guardado"), [("graduacion", "graduacion"), (None, None), ("", None)]
)
def test_la_api_acepta_solo_las_dos_opciones(cliente, campo, valor, guardado):
    respuesta = cliente.patch(URL, {campo: valor}, format="json")
    assert respuesta.status_code == 200
    assert respuesta.json()[campo] == guardado


def test_la_subida_de_foto_no_cambia_el_accesorio(cliente, usuario):
    cliente.put(f"{URL}foto/", {"accesorio": "corona"}, format="multipart")
    usuario.refresh_from_db()
    assert usuario.accesorio_perfil == "graduacion"


def test_el_modelo_tampoco_los_valida(usuario):
    for campo in ("accesorio_perfil", "banner_perfil"):
        for valor in RETIRADOS:
            setattr(usuario, campo, valor)
            with pytest.raises(ValidationError) as error:
                usuario.clean_fields()
            assert campo in error.value.message_dict
        setattr(usuario, campo, "graduacion")


def test_el_admin_no_ofrece_estos_campos(usuario, rf):
    superusuario = get_user_model()(is_superuser=True, is_staff=True, is_active=True)
    peticion = rf.get("/admin/")
    peticion.user = superusuario
    formulario = admin.site._registry[get_user_model()].get_form(peticion, usuario)
    assert not {"accesorio_perfil", "banner_perfil"} & set(formulario.base_fields)


def test_solo_hay_dos_rutas_de_perfil_propio():
    rutas = {
        str(patron.pattern)
        for patron in get_resolver().url_patterns
        if "auth/perfil" in str(patron.pattern)
    }
    assert rutas == {"api/v1/auth/perfil/", "api/v1/auth/perfil/foto/"}
