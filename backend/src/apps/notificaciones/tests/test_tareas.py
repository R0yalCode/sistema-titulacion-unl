"""Las tareas siguen al estado real del trámite: sin duplicados y se cierran solas."""

import io

import pytest
from rest_framework.test import APIClient

from apps.authentication.adapters.models import Role, User, UserRole
from apps.expedientes.services import enviar_expediente, iniciar_verificacion
from apps.expedientes.services.crear_expediente import registrar_expediente
from apps.notificaciones.adapters.models import NotificacionInterna as N
from apps.notificaciones.services.tareas import sincronizar_tareas
from apps.peticiones.services import cargar_documento, solicitar_emision
from apps.resoluciones.services import declarar_aptitud, emitir_informe
from apps.verificacion.services import (
    evaluar_checklist,
    registrar_observacion,
    subsanar_requisito,
)

pytestmark = pytest.mark.django_db

CARRERA = "11111111-1111-4111-8111-111111111111"
FACULTAD = "22222222-2222-4222-8222-222222222222"
OTRA = "33333333-3333-4333-8333-333333333333"


def _pdf():
    archivo = io.BytesIO(b"%PDF-1.4\n%%EOF")
    archivo.name = "documento.pdf"
    return archivo


def _cuenta(rol, nombre, *, carrera=CARRERA, facultad=FACULTAD, activa=True):
    user = User.objects.create_user(
        username=nombre.lower(),
        password="x",
        first_name=nombre,
        last_name="Prueba",
        carrera_id=carrera,
        facultad_id=facultad,
        is_active=activa,
    )
    UserRole.objects.create(user=user, role=Role.objects.get_or_create(name=rol)[0])
    return user


@pytest.fixture(autouse=True)
def media(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    settings.PRIVATE_MEDIA_ROOT = tmp_path / "private"


@pytest.fixture
def gente():
    cuentas = {
        "estudiante": _cuenta("ESTUDIANTE", "Ana"),
        "secretaria": _cuenta("SECRETARIA_CARRERA", "Rosa"),
        "director": _cuenta("DIRECTOR_CARRERA", "Luis"),
        "abogado": _cuenta("SECRETARIO_ABOGADO", "Marco"),
        "analista": _cuenta("ANALISTA_APOYO", "Elena"),
        "decano": _cuenta("DECANO", "Pablo"),
    }
    # Nunca deben recibir avisos: otro ámbito o cuenta inactiva.
    _cuenta("SECRETARIO_ABOGADO", "Ajeno", carrera=OTRA, facultad=OTRA)
    _cuenta("SECRETARIO_ABOGADO", "Inactivo", activa=False)
    return cuentas


@pytest.fixture
def expediente(gente):
    return registrar_expediente(gente["estudiante"], CARRERA, facultad_id=FACULTAD)


def _abiertas():
    """{(persona, tipo)} de las tareas pendientes; falla si hay duplicados."""
    claves = [
        (n.usuario_destino.first_name, n.tipo, n.peticion_id)
        for n in N.objects.filter(atendida_en__isnull=True).exclude(
            tipo__in=N.TIPOS_SIN_TAREA
        )
    ]
    assert len(claves) == len(set(claves))
    return {(persona, tipo) for persona, tipo, _ in claves}


def _cargar_todo(expediente, estudiante):
    for peticion in expediente.peticiones_documentales.all():
        cargar_documento.execute(estudiante, peticion.pk, _pdf(), "documento.pdf")


def _en_verificacion(expediente, gente):
    _cargar_todo(expediente, gente["estudiante"])
    enviar_expediente.execute(expediente, actor=gente["estudiante"])
    iniciar_verificacion.execute(expediente.pk, actor=gente["abogado"])
    expediente.refresh_from_db()


def test_recorrido_completo(expediente, gente):
    estudiante, abogado = gente["estudiante"], gente["abogado"]
    assert _abiertas() == {("Ana", "DOCUMENTO_PENDIENTE")}

    peticion = expediente.peticiones_documentales.filter(
        dependencia_emisora="SECRETARIA_CARRERA"
    ).first()
    solicitar_emision.execute(estudiante, peticion.pk)
    assert ("Rosa", "SOLICITUD_EMISION") in _abiertas()
    cargar_documento.execute(gente["secretaria"], peticion.pk, _pdf(), "documento.pdf")
    assert _abiertas() == {("Ana", "DOCUMENTO_PENDIENTE")}
    assert "Faltan 4 de 5" in N.objects.get(tipo="DOCUMENTO_PENDIENTE").mensaje
    assert N.objects.filter(
        usuario_destino=estudiante, titulo__startswith="Documento disponible"
    ).exists()

    _cargar_todo(expediente, estudiante)
    assert _abiertas() == {("Ana", "ENVIAR_EXPEDIENTE")}
    enviar_expediente.execute(expediente, actor=estudiante)
    assert _abiertas() == {("Marco", "INICIAR_VERIFICACION")}
    iniciar_verificacion.execute(expediente.pk, actor=abogado)
    revision = {("Marco", "REVISAR_REQUISITOS"), ("Elena", "REVISAR_REQUISITOS")}
    assert _abiertas() == revision

    items = list(expediente.checklist_verificaciones.all())
    registrar_observacion.execute(
        abogado,
        expediente.pk,
        expediente.peticiones_documentales.get(requisito=items[0].requisito).pk,
        "Falta la fecha de emisión",
    )
    assert _abiertas() == {
        ("Ana", "DOCUMENTO_OBSERVADO"),
        ("Rosa", "DOCUMENTO_OBSERVADO"),
    }
    aviso = N.objects.get(usuario_destino=estudiante, tipo="DOCUMENTO_OBSERVADO")
    assert "Falta la fecha de emisión" in aviso.mensaje
    # La corrige la Secretaría: también se cierra la tarea del estudiante.
    subsanar_requisito.execute(gente["secretaria"], items[0].pk, _pdf(), "v2.pdf")
    assert _abiertas() == revision

    for item in items:
        evaluar_checklist.execute(gente["analista"], item.pk, "VERIFICADO")
    assert _abiertas() == {("Marco", "EMITIR_INFORME")}
    emitir_informe(abogado, expediente.pk)
    assert _abiertas() == {("Pablo", "DECLARAR_APTITUD")}
    declarar_aptitud(gente["decano"], expediente.pk, _pdf())
    assert _abiertas() == set()
    cerradas = N.objects.exclude(tipo__in=N.TIPOS_SIN_TAREA)
    assert all(n.leida and n.atendida_en for n in cerradas)


def test_director_recibe_un_aviso_y_no_una_tarea(expediente, gente):
    peticion = expediente.peticiones_documentales.get(
        dependencia_emisora="DIRECTOR_CARRERA"
    )
    solicitar_emision.execute(gente["estudiante"], peticion.pk)
    aviso = N.objects.get(usuario_destino=gente["director"])
    assert (aviso.categoria, aviso.pendiente) == ("INFORMATIVA", False)


def test_sincronizar_es_idempotente_y_respeta_lo_leido(expediente, gente):
    N.objects.update(leida=True)
    antes = list(N.objects.values())
    sincronizar_tareas(expediente)
    sincronizar_tareas(expediente)
    assert list(N.objects.values()) == antes


def test_si_la_operacion_falla_no_queda_ningun_aviso(expediente, gente, monkeypatch):
    _en_verificacion(expediente, gente)
    antes = list(N.objects.order_by("pk").values())

    def falla(*args, **kwargs):
        raise RuntimeError

    monkeypatch.setattr(
        "apps.verificacion.services.registrar_observacion.sincronizar_tareas", falla
    )
    with pytest.raises(RuntimeError):
        registrar_observacion.execute(
            gente["abogado"],
            expediente.pk,
            expediente.peticiones_documentales.first().pk,
            "Ilegible",
        )
    assert list(N.objects.order_by("pk").values()) == antes


def test_la_api_publica_categoria_y_pendiente(expediente, gente):
    cliente = APIClient()
    cliente.force_authenticate(gente["estudiante"])
    (aviso,) = cliente.get("/api/v1/notificaciones/").json()["results"]
    assert aviso["tipo"] == "DOCUMENTO_PENDIENTE"
    assert aviso["categoria"] == "DOCUMENTO"
    assert aviso["pendiente"] is True and aviso["leida"] is False
    # Leer un aviso no da por hecha la tarea.
    cliente.patch(f"/api/v1/notificaciones/{aviso['id']}/marcar-leida/")
    (aviso,) = cliente.get("/api/v1/notificaciones/").json()["results"]
    assert aviso["leida"] is True and aviso["pendiente"] is True
