"""DEC-02, Opción A: solicitud y carga de los certificados del Art. 235.

Plan `docs/auditorias/PLAN_RETIRADA_RESPONSABLE_DEPENDENCIA.md`, verificaciones
V1-V5 y V8:

- El estudiante solicita la emisión de los cinco requisitos y la notificación
  llega al responsable de trámite de la carrera del expediente.
- Ninguna solicitud depende de una cuenta `RESPONSABLE_DEPENDENCIA`.
- Sin responsable en la carrera no se notifica a otra carrera (H-27).
- La Secretaría de Carrera carga prácticas, idioma B1 y Tesorería (y récord);
  VULN-002 sigue vigente (otra carrera y el requisito del director, no).
- La migración `0004_opcion_a_dependencia_emisora` cambia solo el
  responsable de trámite y es reversible.
"""

import io
import itertools

import pytest
from django.core.cache import cache
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from rest_framework.test import APIClient

from apps.authentication.adapters.models import Role, User, UserRole
from apps.expedientes.services import crear_expediente
from apps.notificaciones.adapters.models import NotificacionInterna
from apps.peticiones.adapters.models import CatalogoDocumental, PeticionDocumental

pytestmark = pytest.mark.django_db

CARRERA = "aaaaaaaa-0a0a-4a0a-8a0a-000000000001"
OTRA_CARRERA = "aaaaaaaa-0a0a-4a0a-8a0a-000000000002"
FACULTAD = "bbbbbbbb-0a0a-4a0a-8a0a-000000000001"
_CEDULAS = itertools.count(4070000001)
PDF_VALIDO = (
    b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
    b"2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\n"
    b"trailer\n<< /Root 1 0 R >>\n%%EOF\n"
)

ROL_RETIRADO = "RESPONSABLE_DEPENDENCIA"
RESPONSABLE_ESPERADO = {
    "ART235-01-RECORD-ACADEMICO": "SECRETARIA_CARRERA",
    "ART235-02-PRACTICAS-VINCULACION": "SECRETARIA_CARRERA",
    "ART235-03-IDIOMA-B1": "SECRETARIA_CARRERA",
    "ART235-04-DIRECTOR-TRABAJO": "DIRECTOR_CARRERA",
    "ART235-05-TESORERIA": "SECRETARIA_CARRERA",
}
CARGABLES_POR_SECRETARIA = [
    codigo
    for codigo, rol in RESPONSABLE_ESPERADO.items()
    if rol == "SECRETARIA_CARRERA"
]
OPCION_A = (
    "ART235-02-PRACTICAS-VINCULACION",
    "ART235-03-IDIOMA-B1",
    "ART235-05-TESORERIA",
)


def _usuario(rol, carrera=CARRERA, activo=True):
    numero = next(_CEDULAS)
    user = User.objects.create_user(
        username=f"opa_{rol.lower()}_{numero}",
        password="x",
        cedula=f"{numero:010d}",
        carrera_id=carrera,
        facultad_id=FACULTAD,
        is_active=activo,
    )
    UserRole.objects.create(user=user, role=Role.objects.get_or_create(name=rol)[0])
    return user


def _cliente(user):
    client = APIClient()
    client.force_authenticate(user=user)
    client.raise_request_exception = False
    return client


@pytest.fixture(autouse=True)
def _limpiar_cache():
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def estudiante():
    return _usuario("ESTUDIANTE")


@pytest.fixture
def expediente(estudiante):
    return crear_expediente.registrar_expediente(estudiante, CARRERA)


def _peticion(expediente, codigo):
    return PeticionDocumental.objects.get(
        expediente=expediente, requisito__codigo_requisito=codigo
    )


def _solicitar(user, peticion):
    return _cliente(user).post(
        f"/api/v1/peticiones/{peticion.pk}/solicitar-emision/", {}, format="json"
    )


def _cargar(user, peticion):
    archivo = io.BytesIO(PDF_VALIDO)
    archivo.name = "certificado.pdf"
    return _cliente(user).post(
        f"/api/v1/peticiones/{peticion.pk}/documento/",
        {"archivo": archivo},
        format="multipart",
    )


# --- catálogo y peticiones -------------------------------------------------


def test_catalogo_base_aplica_la_opcion_a():
    catalogo = dict(
        CatalogoDocumental.objects.filter(codigo_requisito__in=RESPONSABLE_ESPERADO)
        .values_list("codigo_requisito", "rol_emisor_sugerido")
    )
    assert catalogo == RESPONSABLE_ESPERADO
    assert not CatalogoDocumental.objects.filter(
        rol_emisor_sugerido=ROL_RETIRADO
    ).exists()


def test_expediente_nuevo_hereda_el_responsable_de_tramite(expediente):
    asignadas = dict(
        expediente.peticiones_documentales.values_list(
            "requisito__codigo_requisito", "dependencia_emisora"
        )
    )
    assert asignadas == RESPONSABLE_ESPERADO


# --- V1 / V2: solicitud ----------------------------------------------------


@pytest.mark.parametrize("codigo", list(RESPONSABLE_ESPERADO))
def test_estudiante_solicita_y_notifica_al_responsable_de_su_carrera(
    estudiante, expediente, codigo
):
    responsable = _usuario(RESPONSABLE_ESPERADO[codigo])
    _usuario(RESPONSABLE_ESPERADO[codigo], carrera=OTRA_CARRERA)
    peticion = _peticion(expediente, codigo)

    respuesta = _solicitar(estudiante, peticion)

    assert respuesta.status_code == 200, respuesta.content
    peticion.refresh_from_db()
    assert peticion.estado_peticion == "SOLICITADO"
    destinatarios = list(
        NotificacionInterna.objects.filter(peticion=peticion).values_list(
            "usuario_destino_id", flat=True
        )
    )
    assert destinatarios == [responsable.id]


def test_ninguna_solicitud_depende_del_rol_retirado(estudiante, expediente):
    _usuario("SECRETARIA_CARRERA")
    assert not Role.objects.filter(name=ROL_RETIRADO).exists()

    for codigo in OPCION_A:
        respuesta = _solicitar(estudiante, _peticion(expediente, codigo))
        assert respuesta.status_code == 200, (codigo, respuesta.content)


# --- V3: sin respaldo fuera del ámbito (H-27) --------------------------------


def test_sin_secretaria_en_la_carrera_no_notifica_a_otra_carrera(
    estudiante, expediente
):
    _usuario("SECRETARIA_CARRERA", carrera=OTRA_CARRERA)
    peticion = _peticion(expediente, "ART235-05-TESORERIA")

    respuesta = _solicitar(estudiante, peticion)

    assert respuesta.status_code == 500
    assert respuesta.json()["code"] == "emisor_no_configurado"
    peticion.refresh_from_db()
    assert peticion.estado_peticion == "PENDIENTE"
    assert not NotificacionInterna.objects.filter(peticion=peticion).exists()


def test_secretaria_inactiva_no_recibe_solicitudes(estudiante, expediente):
    _usuario("SECRETARIA_CARRERA", activo=False)
    peticion = _peticion(expediente, "ART235-03-IDIOMA-B1")

    respuesta = _solicitar(estudiante, peticion)

    assert respuesta.status_code == 500
    assert respuesta.json()["code"] == "emisor_no_configurado"
    assert not NotificacionInterna.objects.filter(peticion=peticion).exists()


def test_dependencia_sin_ambito_no_tiene_destinatario(estudiante, expediente):
    _usuario("ADMINISTRADOR")
    peticion = _peticion(expediente, "ART235-02-PRACTICAS-VINCULACION")
    PeticionDocumental.objects.filter(pk=peticion.pk).update(
        dependencia_emisora="ADMINISTRADOR"
    )

    respuesta = _solicitar(estudiante, peticion)

    assert respuesta.status_code == 500
    assert respuesta.json()["code"] == "emisor_no_configurado"


# --- V4 / V5: carga ----------------------------------------------------------


@pytest.mark.parametrize("codigo", CARGABLES_POR_SECRETARIA)
def test_secretaria_de_la_carrera_carga_el_certificado(expediente, codigo):
    secretaria = _usuario("SECRETARIA_CARRERA")
    peticion = _peticion(expediente, codigo)

    respuesta = _cargar(secretaria, peticion)

    assert respuesta.status_code == 201, respuesta.content
    documento = peticion.documentos_entregados.get()
    assert documento.subido_por_id == secretaria.id


@pytest.mark.parametrize("codigo", OPCION_A)
def test_estudiante_sigue_cargando_sus_certificados(estudiante, expediente, codigo):
    respuesta = _cargar(estudiante, _peticion(expediente, codigo))
    assert respuesta.status_code == 201, respuesta.content


def test_secretaria_de_otra_carrera_no_carga(expediente):
    ajena = _usuario("SECRETARIA_CARRERA", carrera=OTRA_CARRERA)
    peticion = _peticion(expediente, "ART235-05-TESORERIA")

    assert _cargar(ajena, peticion).status_code == 404
    assert not peticion.documentos_entregados.exists()


def test_secretaria_no_carga_el_requisito_del_director(expediente):
    """ART235-04 queda fuera de este cambio (D6): sigue asignado a la Dirección."""
    secretaria = _usuario("SECRETARIA_CARRERA")
    peticion = _peticion(expediente, "ART235-04-DIRECTOR-TRABAJO")

    assert _cargar(secretaria, peticion).status_code == 403
    assert not peticion.documentos_entregados.exists()


# --- V8: migración 0004 -----------------------------------------------------


@pytest.mark.django_db(transaction=True)
def test_migracion_0004_es_reversible_y_solo_cambia_el_responsable():
    hojas = MigrationExecutor(connection).loader.graph.leaf_nodes()
    resto = [nodo for nodo in hojas if nodo[0] != "peticiones"]
    anterior = [("peticiones", "0003_documentoentregado_and_more"), *resto]
    actual = [("peticiones", "0004_opcion_a_dependencia_emisora"), *resto]

    executor = MigrationExecutor(connection)
    executor.migrate(anterior)
    apps_anteriores = executor.loader.project_state(anterior).apps
    Catalogo = apps_anteriores.get_model("peticiones", "CatalogoDocumental")
    Peticion = apps_anteriores.get_model("peticiones", "PeticionDocumental")
    Expediente = apps_anteriores.get_model("expedientes", "ExpedienteTitulacion")
    Usuario = apps_anteriores.get_model("authentication", "User")

    # Estado de la 0002 histórica: los tres requisitos con el rol retirado. Se
    # siembra aquí porque una prueba transaccional anterior puede haber vaciado
    # las tablas (pytest-django las ejecuta al final y hace flush).
    for codigo, rol in RESPONSABLE_ESPERADO.items():
        Catalogo.objects.update_or_create(
            codigo_requisito=codigo,
            defaults={
                "nombre": codigo,
                "rol_emisor_sugerido": ROL_RETIRADO if codigo in OPCION_A else rol,
                "es_obligatorio_base": True,
                "fase": "FASE_1",
                "activo": True,
            },
        )
    assert set(
        Catalogo.objects.filter(rol_emisor_sugerido=ROL_RETIRADO).values_list(
            "codigo_requisito", flat=True
        )
    ) == set(OPCION_A)

    alumno = Usuario.objects.create(
        username="opa_migracion", cedula="4079999999", carrera_id=CARRERA
    )
    expediente = Expediente.objects.create(
        numero_expediente="EXP-OPA-0001",
        estudiante=alumno,
        carrera_id=CARRERA,
        facultad_id=FACULTAD,
    )
    for requisito in Catalogo.objects.filter(codigo_requisito__in=RESPONSABLE_ESPERADO):
        Peticion.objects.create(
            expediente=expediente,
            requisito=requisito,
            estado_peticion="CARGADO",
            dependencia_emisora=requisito.rol_emisor_sugerido,
        )
    antes = {
        p.requisito.codigo_requisito: (p.estado_peticion, p.fecha_actualizacion)
        for p in Peticion.objects.filter(expediente_id=expediente.pk).select_related(
            "requisito"
        )
    }

    executor = MigrationExecutor(connection)
    executor.migrate(actual)
    apps_actuales = executor.loader.project_state(actual).apps
    Peticion = apps_actuales.get_model("peticiones", "PeticionDocumental")
    Catalogo = apps_actuales.get_model("peticiones", "CatalogoDocumental")

    despues = {
        p.requisito.codigo_requisito: p
        for p in Peticion.objects.filter(expediente_id=expediente.pk).select_related(
            "requisito"
        )
    }
    responsables = {c: p.dependencia_emisora for c, p in despues.items()}
    assert responsables == RESPONSABLE_ESPERADO
    assert {
        c: (p.estado_peticion, p.fecha_actualizacion) for c, p in despues.items()
    } == antes
    assert not Catalogo.objects.filter(rol_emisor_sugerido=ROL_RETIRADO).exists()

    executor = MigrationExecutor(connection)
    executor.migrate(anterior)
    apps_revertidas = executor.loader.project_state(anterior).apps
    Peticion = apps_revertidas.get_model("peticiones", "PeticionDocumental")
    Catalogo = apps_revertidas.get_model("peticiones", "CatalogoDocumental")
    assert set(
        Peticion.objects.filter(
            expediente_id=expediente.pk, dependencia_emisora=ROL_RETIRADO
        ).values_list(
            "requisito__codigo_requisito", flat=True
        )
    ) == set(OPCION_A)
    assert set(
        Catalogo.objects.filter(rol_emisor_sugerido=ROL_RETIRADO).values_list(
            "codigo_requisito", flat=True
        )
    ) == set(OPCION_A)

    MigrationExecutor(connection).migrate(hojas)
