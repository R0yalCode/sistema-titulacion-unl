"""Baja lógica reversible de las cuentas de RESPONSABLE_DEPENDENCIA (RR-4, V10).

Comprueba que el comando `retirar_cuentas_responsable_dependencia`:
- en simulación no modifica nada y escribe un manifiesto sin datos sensibles;
- con `--ejecutar --confirmar` desactiva solo las cuentas cuyo único rol es el
  retirado, les quita el rol y conserva todos sus registros relacionados;
- bloquea el acceso: login por correo, JWT emitido antes y restablecimiento de
  contraseña;
- no toca cuentas con otros roles ni con 2FA confirmado;
- se revierte desde el manifiesto.
"""

import itertools
import json
from datetime import timedelta
from io import StringIO

import pytest
from django.conf import settings
from django.core import mail
from django.core.cache import cache
from django.core.management import call_command
from django.core.management.base import CommandError
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from apps.authentication.adapters.models import (
    EventoAutenticacion,
    MfaChallenge,
    MfaDevice,
    Role,
    User,
    UserRole,
)
from apps.entorno_pruebas.adapters.models import RegistroDatasetSintetico
from apps.expedientes.services import crear_expediente
from apps.notificaciones.adapters.models import NotificacionInterna

pytestmark = pytest.mark.django_db

ROL = "RESPONSABLE_DEPENDENCIA"
COMANDO = "retirar_cuentas_responsable_dependencia"
CARRERA = "cccccccc-4444-4444-8444-000000000001"
FACULTAD = "dddddddd-4444-4444-8444-000000000001"
CLAVE = "Clave-de-prueba-RR4!"
IP_PRUEBA = "203.0.113.77"
AGENTE_PRUEBA = "agente-de-prueba-rr4"
_CEDULAS = itertools.count(4090000001)
CLAVES_PROHIBIDAS = {
    "password",
    "contrasena",
    "cedula",
    "token_hash",
    "secret_encrypted",
    "ip",
    "user_agent",
    "detalle",
}


def _usuario(username, *roles, email=None):
    cedula = f"{next(_CEDULAS):010d}"
    user = User.objects.create_user(
        username=username,
        email=email or f"{username}@unl.edu.ec",
        password=CLAVE,
        cedula=cedula,
        carrera_id=CARRERA,
        facultad_id=FACULTAD,
    )
    for rol in roles:
        UserRole.objects.create(user=user, role=Role.objects.get_or_create(name=rol)[0])
    return user


def _ejecutar(*args):
    salida = StringIO()
    call_command(COMANDO, *args, stdout=salida)
    return salida.getvalue()


def _claves(objeto):
    if isinstance(objeto, dict):
        for clave, valor in objeto.items():
            yield clave
            yield from _claves(valor)
    elif isinstance(objeto, list):
        for valor in objeto:
            yield from _claves(valor)


@pytest.fixture(autouse=True)
def _limpiar_cache():
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def escenario():
    """Dos cuentas a retirar, con historia, y tres que deben quedar intactas."""
    retirada = _usuario("rr4_dependencia_a", ROL)
    retirada_b = _usuario("rr4_dependencia_b", ROL)
    con_otro_rol = _usuario("rr4_mixta", ROL, "SECRETARIA_CARRERA")
    con_2fa = _usuario("rr4_con_2fa", ROL)
    MfaDevice.objects.create(
        user=con_2fa, secret_encrypted="cifrado", confirmed_at=timezone.now()
    )
    ajena = _usuario("rr4_secretaria", "SECRETARIA_CARRERA")

    estudiante = _usuario("rr4_estudiante", "ESTUDIANTE")
    expediente = crear_expediente.registrar_expediente(estudiante, CARRERA)
    peticion = expediente.peticiones_documentales.first()
    NotificacionInterna.objects.create(
        usuario_destino=retirada,
        expediente=expediente,
        peticion=peticion,
        titulo="Solicitud de emision: prueba",
        mensaje="Mensaje de prueba",
    )
    MfaChallenge.objects.create(
        user=retirada,
        token_hash="a" * 64,
        purpose=MfaChallenge.Proposito.SETUP,
        expires_at=timezone.now() + timedelta(minutes=5),
    )
    EventoAutenticacion.objects.create(
        user=retirada,
        tipo=EventoAutenticacion.Tipo.LOGIN_EXITOSO,
        ip=IP_PRUEBA,
        user_agent=AGENTE_PRUEBA,
        detalle={"motivo": "detalle-de-prueba"},
    )
    RegistroDatasetSintetico.objects.create(
        lote="rr4-prueba",
        objeto="usuario",
        objeto_id=str(retirada_b.pk),
        clave="usuario:RESPONSABLE_DEPENDENCIA:02",
    )
    return {
        "retiradas": [retirada, retirada_b],
        "intactas": [con_otro_rol, con_2fa, ajena],
        "con_otro_rol": con_otro_rol,
        "con_2fa": con_2fa,
    }


def _conteos():
    return {
        "notificaciones": NotificacionInterna.objects.count(),
        "retos": MfaChallenge.objects.count(),
        "eventos": EventoAutenticacion.objects.count(),
        "registros": RegistroDatasetSintetico.objects.count(),
        "usuarios": User.objects.count(),
    }


# --- simulación y manifiesto -------------------------------------------------


def test_simulacion_no_modifica_y_escribe_manifiesto(escenario, tmp_path):
    destino = tmp_path / "manifiesto.json"
    antes = _conteos()

    salida = _ejecutar("--manifiesto", str(destino))

    assert "Simulación" in salida
    assert "SHA-256:" in salida
    assert _conteos() == antes
    for user in escenario["retiradas"]:
        user.refresh_from_db()
        assert user.is_active
        assert user.has_role(ROL)
    manifiesto = json.loads(destino.read_text(encoding="utf-8"))
    assert manifiesto["modo"] == "simulacion"
    assert {c["id"] for c in manifiesto["cuentas"]} == {
        str(u.pk) for u in escenario["retiradas"]
    }
    assert {(e["id"], e["motivo"]) for e in manifiesto["excluidas"]} == {
        (str(escenario["con_otro_rol"].pk), "tiene otros roles"),
        (str(escenario["con_2fa"].pk), "2FA confirmado"),
    }


def test_manifiesto_describe_la_historia_sin_datos_sensibles(escenario, tmp_path):
    destino = tmp_path / "manifiesto.json"
    _ejecutar("--manifiesto", str(destino))
    texto = destino.read_text(encoding="utf-8")
    manifiesto = json.loads(texto)

    assert not CLAVES_PROHIBIDAS & set(_claves(manifiesto))
    retirada = escenario["retiradas"][0]
    for prohibido in (IP_PRUEBA, AGENTE_PRUEBA, "detalle-de-prueba", "a" * 64):
        assert prohibido not in texto
    for user in escenario["retiradas"]:
        assert user.cedula not in texto
        assert user.password not in texto

    cuenta = next(c for c in manifiesto["cuentas"] if c["id"] == str(retirada.pk))
    assert len(cuenta["notificaciones"]) == 1
    assert cuenta["notificaciones"][0]["leida"] is False
    assert [r["purpose"] for r in cuenta["retos_mfa"]] == ["SETUP"]
    assert [e["tipo"] for e in cuenta["eventos_autenticacion"]] == ["LOGIN_EXITOSO"]
    otra = next(
        c for c in manifiesto["cuentas"] if c["id"] == str(escenario["retiradas"][1].pk)
    )
    assert otra["origen"] == "dataset seed_sgt_siaaf"
    assert otra["registro_dataset"][0]["clave"] == "usuario:RESPONSABLE_DEPENDENCIA:02"


def test_manifiesto_dentro_del_repositorio_se_rechaza(escenario):
    destino = settings.BASE_DIR / "manifiesto_rr4.json"
    with pytest.raises(CommandError, match="fuera del repositorio"):
        _ejecutar("--manifiesto", str(destino))
    assert not destino.exists()


def test_no_sobrescribe_un_manifiesto_existente(escenario, tmp_path):
    destino = tmp_path / "manifiesto.json"
    destino.write_text("previo", encoding="utf-8")
    with pytest.raises(CommandError, match="no se sobrescribe"):
        _ejecutar("--manifiesto", str(destino))
    assert destino.read_text(encoding="utf-8") == "previo"


def test_ejecutar_sin_confirmar_no_hace_nada(escenario, tmp_path):
    with pytest.raises(CommandError, match="--confirmar"):
        _ejecutar("--manifiesto", str(tmp_path / "m.json"), "--ejecutar")
    assert all(
        User.objects.get(pk=u.pk).is_active for u in escenario["retiradas"]
    )


# --- baja lógica ----------------------------------------------------------------


def test_ejecutar_desactiva_quita_el_rol_y_conserva_la_historia(escenario, tmp_path):
    antes = _conteos()
    claves_antes = {u.pk: u.password for u in escenario["retiradas"]}

    _ejecutar("--manifiesto", str(tmp_path / "m.json"), "--ejecutar", "--confirmar")

    for user in escenario["retiradas"]:
        user.refresh_from_db()
        assert not user.is_active
        assert not user.role_assignments.exists()
        assert user.password == claves_antes[user.pk]
    assert _conteos() == antes
    for user in escenario["intactas"]:
        user.refresh_from_db()
        assert user.is_active
    assert escenario["con_otro_rol"].has_role(ROL)
    assert escenario["con_2fa"].has_role(ROL)
    manifiesto = json.loads((tmp_path / "m.json").read_text(encoding="utf-8"))
    assert manifiesto["modo"] == "ejecucion"


def test_la_cuenta_retirada_no_puede_autenticarse(escenario, tmp_path):
    retirada = escenario["retiradas"][0]
    token_previo = str(AccessToken.for_user(retirada))
    login = {"email": retirada.email, "password": CLAVE}
    cliente = APIClient()
    assert cliente.post(reverse("auth-login"), login, format="json").status_code == 200
    con_jwt = APIClient()
    con_jwt.credentials(HTTP_AUTHORIZATION=f"Bearer {token_previo}")
    assert con_jwt.get("/api/v1/notificaciones/").status_code == 403

    _ejecutar("--manifiesto", str(tmp_path / "m.json"), "--ejecutar", "--confirmar")
    cache.clear()

    rechazo = APIClient().post(reverse("auth-login"), login, format="json")
    assert rechazo.status_code == 401
    assert rechazo.json()["code"] == "credenciales_invalidas"
    assert con_jwt.get("/api/v1/notificaciones/").status_code == 401
    mail.outbox.clear()
    respuesta = APIClient().post(
        reverse("auth-password-reset"), {"email": retirada.email}, format="json"
    )
    assert respuesta.status_code == 200
    assert mail.outbox == []


# --- reversión ----------------------------------------------------------------------


def test_revertir_restablece_las_cuentas(escenario, tmp_path):
    destino = tmp_path / "m.json"
    _ejecutar("--manifiesto", str(destino), "--ejecutar", "--confirmar")

    salida = _ejecutar("--revertir", str(destino), "--confirmar")

    assert "Cuentas restauradas: 2" in salida
    for user in escenario["retiradas"]:
        user.refresh_from_db()
        assert user.is_active
        assert user.has_role(ROL)


def test_revertir_exige_un_manifiesto_de_ejecucion(escenario, tmp_path):
    destino = tmp_path / "simulacion.json"
    _ejecutar("--manifiesto", str(destino))
    with pytest.raises(CommandError, match="baja ejecutada"):
        _ejecutar("--revertir", str(destino), "--confirmar")


def test_sin_cuentas_del_rol_no_cambia_nada(tmp_path):
    ajena = _usuario("rr4_sola", "ESTUDIANTE")

    salida = _ejecutar(
        "--manifiesto", str(tmp_path / "m.json"), "--ejecutar", "--confirmar"
    )

    assert "Cuentas retiradas: 0" in salida
    ajena.refresh_from_db()
    assert ajena.is_active
