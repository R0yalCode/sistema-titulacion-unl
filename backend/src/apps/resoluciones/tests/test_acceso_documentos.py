"""Quién lee cada PDF: por rol, por ámbito y sin sesión."""

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.academico.adapters.models import Carrera, Facultad
from apps.authentication.adapters.models import Role, User, UserRole
from apps.expedientes.services import enviar_expediente, iniciar_verificacion
from apps.expedientes.services.crear_expediente import registrar_expediente
from apps.peticiones.adapters.models import DocumentoEntregado
from apps.peticiones.services import cargar_documento
from apps.resoluciones.services import declarar_aptitud, emitir_informe
from apps.verificacion.services import evaluar_checklist

pytestmark = pytest.mark.django_db
PDF = b"%PDF-1.4\ncontenido\n%%EOF"
PERSONAL = (
    "SECRETARIA_CARRERA",
    "DIRECTOR_CARRERA",
    "SECRETARIO_ABOGADO",
    "ANALISTA_APOYO",
    "DECANO",
    "ADMINISTRADOR",
)


def _pdf(nombre="Récord académico.pdf"):
    return SimpleUploadedFile(nombre, PDF, "application/pdf")


def _unidad(codigo):
    facultad = Facultad.objects.create(
        codigo=f"F-{codigo}", nombre=f"Facultad {codigo}"
    )
    return Carrera.objects.create(
        codigo=f"C-{codigo}", nombre=f"Carrera {codigo}", facultad=facultad
    )


def _usuario(rol, carrera, sufijo=""):
    user = User.objects.create_user(
        username=f"{rol}{carrera.codigo}{sufijo}".lower(),
        password="x",
        carrera_id=carrera.pk,
        facultad_id=carrera.facultad_id,
    )
    UserRole.objects.create(user=user, role=Role.objects.get_or_create(name=rol)[0])
    return user


def _estado(usuario, url):
    cliente = APIClient()
    if usuario:
        cliente.force_authenticate(usuario)
    return cliente.get(url).status_code


@pytest.fixture
def escena(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    settings.PRIVATE_MEDIA_ROOT = tmp_path / "private"
    propia, ajena = _unidad("1"), _unidad("2")
    cuentas = {rol: _usuario(rol, propia) for rol in ("ESTUDIANTE", *PERSONAL)}
    otras = {rol: _usuario(rol, ajena) for rol in ("ESTUDIANTE", *PERSONAL)}
    estudiante, abogado = cuentas["ESTUDIANTE"], cuentas["SECRETARIO_ABOGADO"]
    expediente = registrar_expediente(
        estudiante, propia.pk, facultad_id=propia.facultad_id
    )
    for peticion in expediente.peticiones_documentales.all():
        cargar_documento.execute(
            estudiante, peticion.pk, _pdf(), "Récord académico.pdf"
        )
    enviar_expediente.execute(expediente, actor=estudiante)
    iniciar_verificacion.execute(expediente.pk, actor=abogado)
    for item in expediente.checklist_verificaciones.all():
        evaluar_checklist.execute(abogado, item.pk, "VERIFICADO")
    emitir_informe(abogado, expediente.pk)
    return expediente, cuentas, otras


def _urls(expediente):
    return {
        p.dependencia_emisora: f"/api/v1/peticiones/{p.pk}/documento/"
        for p in expediente.peticiones_documentales.all()
    }


@pytest.mark.parametrize(
    "rol",
    [
        "ESTUDIANTE",
        "SECRETARIA_CARRERA",
        "SECRETARIO_ABOGADO",
        "ANALISTA_APOYO",
        "DECANO",
        "ADMINISTRADOR",
    ],
)
def test_lee_todos_los_requisitos_de_su_ambito(escena, rol):
    expediente, cuentas, otras = escena
    for url in _urls(expediente).values():
        cliente = APIClient()
        cliente.force_authenticate(cuentas[rol])
        respuesta = cliente.get(url)
        assert respuesta.status_code == 200
        assert b"".join(respuesta.streaming_content) == PDF
        assert respuesta["Content-Type"] == "application/pdf"
        assert respuesta["Cache-Control"] == "private, no-store"
        assert respuesta["X-Content-Type-Options"] == "nosniff"
        assert "R%C3%A9cord%20acad%C3%A9mico.pdf" in respuesta["Content-Disposition"]
        if rol != "ADMINISTRADOR":
            assert _estado(otras[rol], url) == 404


def test_director_solo_lee_lo_asignado_a_su_rol(escena):
    expediente, cuentas, _ = escena
    urls = _urls(expediente)
    assert _estado(cuentas["DIRECTOR_CARRERA"], urls["DIRECTOR_CARRERA"]) == 200
    assert _estado(cuentas["DIRECTOR_CARRERA"], urls["SECRETARIA_CARRERA"]) == 404


def test_leer_no_da_permiso_para_cargar(escena):
    expediente, cuentas, _ = escena
    url = _urls(expediente)["SECRETARIA_CARRERA"]
    for rol in ("SECRETARIO_ABOGADO", "ANALISTA_APOYO", "DECANO"):
        cliente = APIClient()
        cliente.force_authenticate(cuentas[rol])
        respuesta = cliente.post(url, {"archivo": _pdf()}, format="multipart")
        assert respuesta.status_code in (400, 403)
    assert DocumentoEntregado.objects.count() == 5


def test_informe_y_memorando_por_rol(escena):
    expediente, cuentas, otras = escena
    base = f"/api/v1/expedientes/{expediente.pk}/resoluciones"
    elaboran = {"SECRETARIO_ABOGADO", "ANALISTA_APOYO", "DECANO", "ADMINISTRADOR"}
    for rol, usuario in cuentas.items():
        esperado = 200 if rol in elaboran else 403
        assert _estado(usuario, f"{base}/informe/") == esperado, rol
        # Todavía no hay memorando.
        assert _estado(usuario, f"{base}/memorando/") == 404, rol

    declarar_aptitud(cuentas["DECANO"], expediente.pk, _pdf("memorando.pdf"))
    for rol, usuario in cuentas.items():
        assert _estado(usuario, f"{base}/memorando/") == 200, rol
    for rol, usuario in otras.items():
        if rol != "ADMINISTRADOR":
            assert _estado(usuario, f"{base}/memorando/") == 404, rol


def test_sin_sesion_no_se_entrega_nada(escena):
    expediente, _, _ = escena
    urls = [
        *_urls(expediente).values(),
        f"/api/v1/expedientes/{expediente.pk}/resoluciones/informe/",
    ]
    assert {_estado(None, url) for url in urls} == {401}


def test_informe_fuera_de_la_raiz_privada_no_se_entrega(escena, tmp_path):
    expediente, cuentas, _ = escena
    ajeno = tmp_path / "secreto.pdf"
    ajeno.write_bytes(PDF)
    informe = expediente.informe_aptitud
    informe.archivo_informe_path = str(ajeno)
    informe.save()
    url = f"/api/v1/expedientes/{expediente.pk}/resoluciones/informe/"
    assert _estado(cuentas["DECANO"], url) == 404
