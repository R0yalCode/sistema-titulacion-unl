"""Secretaría de Carrera: qué ve, qué atiende y qué no puede hacer."""

import pytest
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from apps.academico.adapters.models import Carrera, Facultad
from apps.authentication.adapters.models import Role, User, UserRole
from apps.expedientes.services import enviar_expediente, iniciar_verificacion
from apps.expedientes.services.crear_expediente import registrar_expediente
from apps.notificaciones.adapters.models import NotificacionInterna
from apps.peticiones.services import cargar_documento, solicitar_emision
from apps.verificacion.services import registrar_observacion

pytestmark = pytest.mark.django_db
BANDEJA = "/api/v1/expedientes/bandeja/"


def _pdf():
    return SimpleUploadedFile("documento.pdf", b"%PDF-1.4\n%%EOF", "application/pdf")


@pytest.fixture(autouse=True)
def entorno(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    settings.PRIVATE_MEDIA_ROOT = tmp_path / "private"
    cache.clear()


@pytest.fixture
def carreras():
    facultad = Facultad.objects.create(codigo="F", nombre="Facultad Uno")
    return [
        Carrera.objects.create(codigo=f"C{n}", nombre=f"Carrera {n}", facultad=facultad)
        for n in (1, 2)
    ]


def _cuenta(rol, nombre, carrera):
    user = User.objects.create_user(
        username=nombre.lower(),
        email=f"{nombre.lower()}@unl.edu.ec",
        password="x",
        first_name=nombre,
        last_name="Prueba",
        cedula=f"99{User.objects.count():08d}",
        carrera_id=carrera.pk,
        facultad_id=carrera.facultad_id,
    )
    UserRole.objects.create(user=user, role=Role.objects.get_or_create(name=rol)[0])
    return user


@pytest.fixture
def secretaria(carreras):
    return _cuenta("SECRETARIA_CARRERA", "Rosa", carreras[0])


@pytest.fixture
def abogado(carreras):
    return _cuenta("SECRETARIO_ABOGADO", "Marco", carreras[0])


def _expediente(nombre, carrera):
    estudiante = _cuenta("ESTUDIANTE", nombre, carrera)
    return registrar_expediente(estudiante, carrera.pk, facultad_id=carrera.facultad_id)


def _verificando(expediente, abogado):
    for peticion in expediente.peticiones_documentales.all():
        cargar_documento.execute(expediente.estudiante, peticion.pk, _pdf(), "d.pdf")
    enviar_expediente.execute(expediente, actor=expediente.estudiante)
    iniciar_verificacion.execute(expediente.pk, actor=abogado)


def _api(usuario):
    cliente = APIClient()
    cliente.force_authenticate(usuario)
    return cliente


def _detalle(usuario, expediente):
    return _api(usuario).get(f"/api/v1/expedientes/{expediente.pk}/").json()


def test_bandeja_de_su_carrera_con_lo_que_debe_atender_primero(
    carreras, secretaria, abogado
):
    en_curso = _expediente("Ana", carreras[0])
    _verificando(en_curso, abogado)
    solicitado = _expediente("Beto", carreras[0])
    for peticion in solicitado.peticiones_documentales.all()[:2]:
        solicitar_emision.execute(solicitado.estudiante, peticion.pk)
    _expediente("Ajeno", carreras[1])

    filas = _api(secretaria).get(BANDEJA).json()["results"]

    assert [
        (f["estudiante_nombre"], f["documentos_cargados"], f["por_atender"])
        for f in filas
    ] == [("Beto Prueba", 0, 2), ("Ana Prueba", 5, 0)]
    assert {f["carrera_nombre"] for f in filas} == {"Carrera 1"}
    assert {f["documentos_total"] for f in filas} == {5}


def test_atiende_una_solicitud_y_el_cambio_persiste(carreras, secretaria):
    expediente = _expediente("Ana", carreras[0])
    peticion = expediente.peticiones_documentales.filter(
        dependencia_emisora="SECRETARIA_CARRERA"
    ).first()
    solicitar_emision.execute(expediente.estudiante, peticion.pk)

    respuesta = _api(secretaria).post(
        f"/api/v1/peticiones/{peticion.pk}/documento/",
        {"archivo": _pdf()},
        format="multipart",
    )

    assert respuesta.status_code == 201
    detalle = _detalle(secretaria, expediente)
    assert detalle["estudiante"] == {
        "id": str(expediente.estudiante_id),
        "nombre": "Ana Prueba",
        "cedula": expediente.estudiante.cedula,
        "email": "ana@unl.edu.ec",
    }
    assert (detalle["carrera_nombre"], detalle["facultad_nombre"]) == (
        "Carrera 1",
        "Facultad Uno",
    )
    cargada = next(p for p in detalle["peticiones"] if p["id"] == str(peticion.pk))
    assert cargada["estado_peticion"] == "CARGADO"
    assert cargada["documento"]["version"] == 1
    assert cargada["documento"]["subido_por"] == "Rosa Prueba"
    faltan = [p for p in detalle["peticiones"] if p["documento"] is None]
    assert len(faltan) == 4
    assert not NotificacionInterna.objects.filter(
        usuario_destino=secretaria, atendida_en__isnull=True
    ).exists()


def test_localiza_y_corrige_un_documento_observado(carreras, secretaria, abogado):
    expediente = _expediente("Ana", carreras[0])
    _verificando(expediente, abogado)
    peticion = expediente.peticiones_documentales.first()
    registrar_observacion.execute(abogado, expediente.pk, peticion.pk, "Sin fecha")

    assert _api(secretaria).get(BANDEJA).json()["results"][0]["por_atender"] == 1
    for usuario in (secretaria, expediente.estudiante):
        observada = next(
            p
            for p in _detalle(usuario, expediente)["peticiones"]
            if p["id"] == str(peticion.pk)
        )
        assert observada["observacion"]["motivo"] == "Sin fecha"
        assert "Marco" not in str(observada["observacion"])  # no revela quién observó

    respuesta = _api(secretaria).post(
        f"/api/v1/checklist/{observada['observacion']['checklist_id']}/subsanar/",
        {"archivo": _pdf()},
        format="multipart",
    )
    assert respuesta.status_code == 201
    detalle = _detalle(secretaria, expediente)
    assert detalle["estado"] == "EN_VERIFICACION"
    corregida = next(p for p in detalle["peticiones"] if p["id"] == str(peticion.pk))
    assert corregida["documento"]["version"] == 2
    assert corregida["observacion"] is None


def test_no_tiene_facultades_de_otros_roles(carreras, secretaria, abogado):
    expediente = _expediente("Ana", carreras[0])
    _verificando(expediente, abogado)
    cliente, base = _api(secretaria), f"/api/v1/expedientes/{expediente.pk}"
    item = expediente.checklist_verificaciones.first()
    assert cliente.get(f"{base}/checklist/").status_code == 403
    for ruta in ("enviar", "iniciar-verificacion", "observar"):
        estado = cliente.post(f"{base}/{ruta}/", {}, format="json").status_code
        assert estado in (403, 404), ruta
    evaluar = {"estado_verificacion": "VERIFICADO"}
    ruta = f"/api/v1/checklist/{item.pk}/"
    assert cliente.put(ruta, evaluar, format="json").status_code == 403
    for recurso in ("informes", "declaratorias"):
        assert cliente.post(f"/api/v1/{recurso}/", {}).status_code == 403


def test_no_ve_expedientes_de_otra_carrera(carreras, secretaria):
    ajeno = _expediente("Ajeno", carreras[1])
    assert _api(secretaria).get(BANDEJA).json()["count"] == 0
    ruta = f"/api/v1/expedientes/{ajeno.pk}/"
    assert _api(secretaria).get(ruta).status_code == 404


def test_la_bandeja_no_hace_consultas_por_fila(carreras, secretaria):
    def consultas():
        with CaptureQueriesContext(connection) as capturadas:
            assert _api(secretaria).get(BANDEJA).status_code == 200
        return len(capturadas)

    _expediente("Ana", carreras[0])
    una = consultas()
    for nombre in ("Beto", "Carla", "Dora"):
        _expediente(nombre, carreras[0])
    assert consultas() == una
