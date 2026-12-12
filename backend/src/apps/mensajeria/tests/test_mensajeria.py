"""Mensajería interna: quién escribe a quién, privacidad y avisos."""

from itertools import permutations

import pytest
from django.contrib import admin
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.authentication.adapters.models import ROLE_CHOICES, Role, User, UserRole
from apps.mensajeria.adapters.models import MensajeInterno
from apps.notificaciones.adapters.models import NotificacionInterna

pytestmark = pytest.mark.django_db
URL = "/api/v1/mensajes/"
ROLES = [codigo for codigo, _ in ROLE_CHOICES]


@pytest.fixture(autouse=True)
def _sin_throttle_acumulado():
    cache.clear()


def _cuenta(nombre, apellido, rol="ESTUDIANTE", **extra):
    user = User.objects.create_user(
        username=f"{nombre}.{apellido}".lower(),
        email=f"{User.objects.count()}@unl.edu.ec",
        password="x",
        first_name=nombre,
        last_name=apellido,
        cedula=f"99{User.objects.count():08d}",
        **extra,
    )
    if rol:
        UserRole.objects.create(user=user, role=Role.objects.get_or_create(name=rol)[0])
    return user


def _api(usuario):
    cliente = APIClient()
    cliente.force_authenticate(usuario)
    return cliente


def _enviar(de, para, asunto="Consulta", cuerpo="Texto reservado"):
    return _api(de).post(
        URL,
        {"destinatario": str(para.pk), "asunto": asunto, "cuerpo": cuerpo},
        format="json",
    )


@pytest.fixture
def ana():
    return _cuenta("Ana", "Pérez")


@pytest.fixture
def luis():
    return _cuenta("Luis", "Muñoz", "DECANO")


@pytest.fixture
def tercero():
    return _cuenta("Eva", "Torres", "ADMINISTRADOR")


# --- Quién puede escribir ----------------------------------------------------


def test_cualquier_rol_escribe_a_cualquier_rol():
    cuentas = {rol: _cuenta("Persona", f"R{i}", rol) for i, rol in enumerate(ROLES)}
    cuentas["OTRO ESTUDIANTE"] = _cuenta("Otro", "Estudiante")
    for de, para in permutations(cuentas.values(), 2):
        assert _enviar(de, para).status_code == 201
    total = len(cuentas) * (len(cuentas) - 1)
    assert MensajeInterno.objects.count() == total


def test_rechaza_inactivos_sin_rol_inexistentes_y_a_si_mismo(ana):
    inactiva = _cuenta("Iris", "Vega", is_active=False)
    sin_rol = _cuenta("Sol", "Rojas", rol=None)
    borrada = _cuenta("Borrada", "Cuenta")
    User.objects.filter(pk=borrada.pk).delete()
    for para in (inactiva, sin_rol, borrada, ana):
        respuesta = _enviar(ana, para)
        assert respuesta.status_code == 400
        assert respuesta.json()["code"] == "destinatario_no_disponible"
    assert not MensajeInterno.objects.exists()


@pytest.mark.parametrize(
    "cambio", [{"asunto": ""}, {"cuerpo": "   "}, {"asunto": "x" * 151}]
)
def test_valida_el_contenido(ana, luis, cambio):
    datos = {"destinatario": str(luis.pk), "asunto": "a", "cuerpo": "b", **cambio}
    assert _api(ana).post(URL, datos, format="json").status_code == 400


def test_busca_por_nombre_y_apellido_sin_tildes_y_muestra_el_rol(ana, luis):
    _cuenta("Luisa", "Muñiz", is_active=False)
    _cuenta("Luis", "Castro", rol=None)

    def buscar(q):
        datos = _api(ana).get(f"{URL}destinatarios/", {"q": q}).json()
        return [p["nombre"] for p in datos["results"]]

    for consulta in ("luis", "MUÑOZ", "munoz", "luis mun", "muñoz luis"):
        assert buscar(consulta) == ["Luis Muñoz"], consulta
    assert buscar("") == ["Luis Muñoz"]  # ni ella misma, ni inactivos, ni sin rol
    assert buscar("perez") == []
    (fila,) = _api(ana).get(f"{URL}destinatarios/").json()["results"]
    assert fila == {"id": str(luis.pk), "nombre": "Luis Muñoz", "roles": ["DECANO"]}


# --- Privacidad --------------------------------------------------------------


def test_un_tercero_no_alcanza_el_mensaje_por_ninguna_ruta(ana, luis, tercero):
    mensaje = _enviar(ana, luis).json()
    cliente, propio = _api(tercero), f"{URL}{mensaje['id']}/"
    respuestas = [
        cliente.get(propio),
        cliente.get(f"{propio}conversacion/"),
        cliente.patch(propio, {"leido": True}, format="json"),
        cliente.post(f"{propio}responder/", {"cuerpo": "hola"}, format="json"),
    ]
    assert {r.status_code for r in respuestas} == {404}
    for carpeta in ("recibidos", "enviados"):
        assert cliente.get(URL, {"carpeta": carpeta}).json()["count"] == 0
    assert cliente.get("/api/v1/notificaciones/").json()["results"] == []
    assert MensajeInterno.objects.get().leido_en is None


def test_sin_sesion_401(ana, luis):
    mensaje = _enviar(ana, luis).json()
    anonimo = APIClient()
    for ruta in ("", "destinatarios/", f"{mensaje['id']}/"):
        assert anonimo.get(f"{URL}{ruta}").status_code == 401


def test_las_bandejas_y_la_consola_no_exponen_el_contenido(ana, luis, rf):
    _enviar(ana, luis)
    assert "Texto reservado" not in _api(luis).get(URL).content.decode()
    aviso = NotificacionInterna.objects.get()
    assert "Texto reservado" not in f"{aviso.titulo}{aviso.mensaje}"
    assert MensajeInterno not in admin.site._registry
    consola = admin.site._registry[NotificacionInterna]
    assert not consola.get_queryset(rf.get("/")).exists()


def test_no_se_puede_suplantar_al_remitente(ana, luis, tercero):
    respuesta = _api(ana).post(
        URL,
        {
            "destinatario": str(luis.pk),
            "asunto": "a",
            "cuerpo": "b",
            "remitente": str(tercero.pk),
            "conversacion": str(tercero.pk),
        },
        format="json",
    )
    assert respuesta.json()["remitente"]["nombre"] == "Ana Pérez"
    mensaje = MensajeInterno.objects.get()
    assert mensaje.remitente == ana and mensaje.conversacion == mensaje.pk


# --- Bandejas, lectura e historial -------------------------------------------


def test_bandejas_lectura_y_aviso(ana, luis):
    mensaje = _enviar(ana, luis).json()
    ruta = f"{URL}{mensaje['id']}/"
    assert _api(ana).get(URL, {"carpeta": "enviados"}).json()["count"] == 1
    assert _api(ana).get(URL).json()["count"] == 0
    assert _api(luis).get(URL, {"leido": "false"}).json()["count"] == 1
    assert _api(ana).get(URL, {"carpeta": "otra"}).status_code == 400

    (aviso,) = _api(luis).get("/api/v1/notificaciones/").json()["results"]
    assert aviso["categoria"] == "MENSAJE" and aviso["leida"] is False
    assert aviso["titulo"] == "Mensaje de Ana Pérez"
    assert aviso["mensaje_interno"] == mensaje["id"]
    assert aviso["expediente"] is None and aviso["expediente_numero"] is None

    # El remitente no puede marcarlo; abrirlo tampoco lo da por leído.
    cambio = {"leido": True}
    assert _api(ana).patch(ruta, cambio, format="json").status_code == 404
    assert _api(luis).get(ruta).json()["leido_en"] is None
    assert _api(luis).patch(ruta, cambio, format="json").json()["leido_en"]
    (aviso,) = _api(luis).get("/api/v1/notificaciones/").json()["results"]
    assert aviso["leida"] is True
    assert _api(ana).get(ruta).json()["leido_en"]  # el remitente ve que se leyó

    assert (
        _api(luis).patch(ruta, {"leido": False}, format="json").json()["leido_en"]
        is None
    )
    (aviso,) = _api(luis).get("/api/v1/notificaciones/").json()["results"]
    assert aviso["leida"] is False


def test_responder_mantiene_la_conversacion(ana, luis):
    primero = _enviar(ana, luis).json()
    segundo = _api(luis).post(
        f"{URL}{primero['id']}/responder/", {"cuerpo": "Respuesta"}, format="json"
    )
    assert segundo.status_code == 201
    tercero = _api(ana).post(
        f"{URL}{segundo.json()['id']}/responder/", {"cuerpo": "Gracias"}, format="json"
    )
    assert tercero.json()["asunto"] == "Re: Consulta"
    otra = _enviar(ana, luis, asunto="Otro tema").json()

    for usuario in (ana, luis):
        historial = _api(usuario).get(f"{URL}{primero['id']}/conversacion/").json()
        assert [m["cuerpo"] for m in historial] == [
            "Texto reservado",
            "Respuesta",
            "Gracias",
        ]
        assert otra["id"] not in {m["id"] for m in historial}
        assert [m["propio"] for m in historial] == [
            m["remitente"]["id"] == str(usuario.pk) for m in historial
        ]


def test_se_responde_tambien_al_propio_mensaje_y_no_a_una_cuenta_inactiva(ana, luis):
    mensaje = _enviar(ana, luis).json()
    ruta = f"{URL}{mensaje['id']}/responder/"
    seguimiento = _api(ana).post(ruta, {"cuerpo": "Añado algo"}, format="json")
    assert seguimiento.json()["destinatario"]["nombre"] == "Luis Muñoz"
    User.objects.filter(pk=luis.pk).update(is_active=False)
    respuesta = _api(ana).post(ruta, {"cuerpo": "¿Sigue ahí?"}, format="json")
    assert respuesta.status_code == 400
    # El historial se conserva.
    historial = _api(ana).get(f"{URL}{mensaje['id']}/conversacion/")
    assert len(historial.json()) == 2


def test_si_el_aviso_falla_el_mensaje_no_se_guarda(ana, luis, monkeypatch):
    def falla(**kwargs):
        raise RuntimeError

    monkeypatch.setattr(NotificacionInterna.objects, "create", falla)
    with pytest.raises(RuntimeError):
        _enviar(ana, luis)
    assert not MensajeInterno.objects.exists()
