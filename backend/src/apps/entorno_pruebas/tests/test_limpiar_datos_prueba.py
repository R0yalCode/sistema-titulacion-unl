"""`limpiar_datos_prueba`: borra solo lo demostrable, completo y sin huérfanos."""

from io import StringIO
from pathlib import Path

import pytest
from django.apps import apps
from django.core.management import CommandError, call_command
from django.db import connection

from apps.authentication.adapters.models import MfaDevice, Role, User, UserRole
from apps.entorno_pruebas import limpieza
from apps.entorno_pruebas.tests.conftest import ejecutar_seed, usuarios_del_dataset
from apps.expedientes.adapters.models import ExpedienteTitulacion
from apps.expedientes.services.crear_expediente import registrar_expediente
from apps.mensajeria.services import mensajes
from apps.notificaciones.adapters.models import EventoAuditoria
from apps.peticiones.adapters.models import CatalogoDocumental

pytestmark = pytest.mark.django_db


def _limpiar(*args):
    salida = StringIO()
    call_command("limpiar_datos_prueba", *args, stdout=salida)
    return salida.getvalue()


def _ejecutar(*args):
    return _limpiar(
        "--ejecutar", "--confirmar-base", str(connection.settings_dict["NAME"]), *args
    )


def _archivos():
    raiz = limpieza.raiz_privada()
    return {p for p in raiz.rglob("*") if p.is_file()} if raiz.exists() else set()


@pytest.fixture(autouse=True)
def media(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    settings.PRIVATE_MEDIA_ROOT = tmp_path / "private"


@pytest.fixture
def admin_conservado():
    return User.objects.create_superuser(
        username="admin", email="admin@unl.edu.ec", password="x"
    )


def test_simula_por_defecto(admin_conservado, dataset_creado):
    antes = User.objects.count(), len(_archivos())
    salida = _limpiar()
    assert "Simulación" in salida and "Cuentas conservadas: admin" in salida
    assert (User.objects.count(), len(_archivos())) == antes


def test_borra_todo_lo_dependiente_y_conserva_admin_y_catalogos(
    admin_conservado, dataset_creado
):
    _, usuario = usuarios_del_dataset()[0]
    MfaDevice.objects.create(user=usuario, secret_encrypted="cifrado")
    _, otro = usuarios_del_dataset()[1]
    mensajes.enviar(usuario, otro.pk, "Asunto", "Texto")
    requisitos, roles = CatalogoDocumental.objects.count(), Role.objects.count()

    _ejecutar()

    connection.check_constraints()
    assert list(User.objects.values_list("username", flat=True)) == ["admin"]
    vacios = (
        "expedientes.ExpedienteTitulacion",
        "expedientes.HistorialEstado",
        "peticiones.PeticionDocumental",
        "peticiones.DocumentoEntregado",
        "verificacion.ChecklistVerification",
        "resoluciones.InformeAptitud",
        "resoluciones.DeclaratoriaAptitud",
        "notificaciones.NotificacionInterna",
        "notificaciones.EventoAuditoria",
        "mensajeria.MensajeInterno",
        "academico.PerfilSGASimulado",
        "authentication.MfaDevice",
        "authentication.UserRole",
    )
    for modelo in vacios:
        assert not apps.get_model(modelo).objects.exists(), modelo
    assert CatalogoDocumental.objects.count() == requisitos
    assert Role.objects.count() == roles


def test_archivos_borra_solo_los_que_no_tienen_registro(dataset_creado):
    vinculados = _archivos()
    assert len(vinculados) == 38  # 33 documentos + 3 informes + 2 memorandos
    raiz = limpieza.raiz_privada()
    huerfano = (
        raiz / "expedientes/2026/00000000-0000-4000-8000-000000000001/20260101_x.pdf"
    )
    huerfano.parent.mkdir(parents=True)
    huerfano.write_bytes(b"%PDF-1.4")
    ajeno = raiz / "otra-carpeta" / "nota.pdf"
    ajeno.parent.mkdir()
    ajeno.write_bytes(b"%PDF-1.4")

    assert "Archivos sin registro: 1 " in _limpiar("--archivos")
    _ejecutar("--archivos")

    assert _archivos() == vinculados | {ajeno}
    assert not huerfano.parent.exists()


def test_despues_de_limpiar_se_puede_regenerar(dataset_creado):
    _ejecutar()
    _ejecutar("--archivos")
    assert _archivos() == set()

    ejecutar_seed()

    assert len(usuarios_del_dataset()) == 26
    assert len(_archivos()) == 38


def test_se_detiene_ante_una_cuenta_que_no_es_de_prueba(dataset_creado):
    User.objects.create_user(username="real", email="real@unl.edu.ec", password="x")
    antes = User.objects.count()
    with pytest.raises(CommandError, match="real"):
        _ejecutar()
    assert User.objects.count() == antes


def test_se_detiene_si_lo_conservado_depende_de_una_cuenta_de_prueba(
    admin_conservado, dataset_creado
):
    expediente = registrar_expediente(admin_conservado, None)
    _, usuario = usuarios_del_dataset("DECANO")[0]
    EventoAuditoria.objects.filter(expediente=expediente).update(usuario=usuario)
    with pytest.raises(CommandError, match="auditoría"):
        _ejecutar()
    assert ExpedienteTitulacion.objects.filter(pk=expediente.pk).exists()


def test_exige_el_nombre_de_la_base(dataset_creado):
    with pytest.raises(CommandError, match="confirmar-base"):
        _limpiar("--ejecutar", "--confirmar-base", "otra")
    assert usuarios_del_dataset()


def test_reconoce_cuentas_por_el_prefijo_de_demostracion(roles):
    cuenta = User.objects.create_user(
        username="demo", email="sgtdemo.demo@unl.edu.ec", password="x"
    )
    UserRole.objects.create(user=cuenta, role=roles["DECANO"])
    _ejecutar()
    assert not User.objects.exists()
    assert not Path(limpieza.raiz_privada()).joinpath("perfiles").exists()
