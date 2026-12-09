"""Retirada de RESPONSABLE_DEPENDENCIA de la autorización (RR-3; V6, V7 y V9).

- V6: el rol no figura en los roles del modelo, en la matriz RBAC, en los
  ámbitos ni en la bandeja.
- V7: la copia de la declaratoria va solo a DECANO y DIRECTOR_CARRERA de la
  facultad, aunque exista una cuenta antigua con el rol retirado.
- V9: la migración `authentication 0005` se detiene si quedan cuentas con el
  rol, borra la fila `Role` cuando no quedan y es reversible.
"""

import itertools

import pytest
from django.db import connection
from django.db.migrations.executor import MigrationExecutor

from apps.authentication.adapters.models import ROLE_CHOICES, Role, User, UserRole
from apps.authentication.adapters.permissions import RBAC_MATRIX
from apps.expedientes.adapters.views import MAPA_INTERVENCION_POR_ROL
from apps.expedientes.services import crear_expediente
from apps.notificaciones.services.notification_service import (
    notificar_declaratoria_emitida,
)
from apps.resoluciones.services.declarar_aptitud import _obtener_autoridades_facultad
from core.adapters.scope_filter import ScopeFilterMixin

pytestmark = pytest.mark.django_db

ROL = "RESPONSABLE_DEPENDENCIA"
CARRERA = "eeeeeeee-3333-4333-8333-000000000001"
FACULTAD = "ffffffff-3333-4333-8333-000000000001"
OTRA_FACULTAD = "ffffffff-3333-4333-8333-000000000002"
_CEDULAS = itertools.count(4080000001)


def _usuario(rol, facultad=FACULTAD):
    numero = next(_CEDULAS)
    user = User.objects.create_user(
        username=f"rr3_{rol.lower()}_{numero}",
        password="x",
        cedula=f"{numero:010d}",
        carrera_id=CARRERA,
        facultad_id=facultad,
    )
    UserRole.objects.create(user=user, role=Role.objects.get_or_create(name=rol)[0])
    return user


# --- V6 -------------------------------------------------------------------------


def test_el_rol_no_figura_en_ninguna_estructura_de_autorizacion():
    assert ROL not in {codigo for codigo, _ in ROLE_CHOICES}
    assert len(ROLE_CHOICES) == 7
    for recurso, metodos in RBAC_MATRIX.items():
        for metodo, concesiones in metodos.items():
            assert ROL not in concesiones, (recurso, metodo)
    assert ROL not in ScopeFilterMixin.ROW_TO_SCOPE
    assert ROL not in MAPA_INTERVENCION_POR_ROL


# --- V7 -------------------------------------------------------------------------


def test_autoridades_de_la_declaratoria_solo_decano_y_director():
    decano = _usuario("DECANO")
    director = _usuario("DIRECTOR_CARRERA")
    _usuario(ROL)
    _usuario("DECANO", facultad=OTRA_FACULTAD)

    assert set(_obtener_autoridades_facultad(FACULTAD)) == {decano, director}


def test_copia_de_la_declaratoria_no_llega_al_rol_retirado():
    estudiante = _usuario("ESTUDIANTE")
    expediente = crear_expediente.registrar_expediente(
        estudiante, CARRERA, facultad_id=FACULTAD
    )
    decano = _usuario("DECANO")
    director = _usuario("DIRECTOR_CARRERA")
    _usuario(ROL)

    _, copias = notificar_declaratoria_emitida(
        expediente=expediente,
        numero_memorando="MEM-162-2026-0001",
        decano_emisor=decano,
    )

    assert {n.usuario_destino_id for n in copias} == {director.id}


# --- V9 -------------------------------------------------------------------------


@pytest.mark.django_db(transaction=True)
def test_migracion_0005_guarda_borrado_y_reversion():
    anterior = [("authentication", "0004_identidad_entorno_bd")]
    actual = [("authentication", "0005_retirar_rol_responsable_dependencia")]
    hojas = MigrationExecutor(connection).loader.graph.leaf_nodes()

    executor = MigrationExecutor(connection)
    executor.migrate(anterior)
    # La vuelta atrás recrea la fila Role del rol retirado.
    assert Role.objects.filter(name=ROL).exists()

    # Con la BD en 0004 la cuenta se crea con el modelo histórico: el modelo
    # actual tiene columnas de migraciones posteriores (0006, perfil).
    historico = executor.loader.project_state(anterior).apps
    numero = next(_CEDULAS)
    cuenta = historico.get_model("authentication", "User").objects.create(
        username=f"rr3_{ROL.lower()}_{numero}",
        cedula=f"{numero:010d}",
        carrera_id=CARRERA,
        facultad_id=FACULTAD,
    )
    historico.get_model("authentication", "UserRole").objects.create(
        user_id=cuenta.pk,
        role=historico.get_model("authentication", "Role").objects.get(name=ROL),
    )
    with pytest.raises(RuntimeError, match="retirar_cuentas_responsable_dependencia"):
        MigrationExecutor(connection).migrate(actual)
    executor = MigrationExecutor(connection)
    assert actual[0] not in executor.loader.applied_migrations
    assert Role.objects.filter(name=ROL).exists()
    assert UserRole.objects.filter(user_id=cuenta.pk, role__name=ROL).exists()

    UserRole.objects.filter(user_id=cuenta.pk, role__name=ROL).delete()
    MigrationExecutor(connection).migrate(actual)
    assert not Role.objects.filter(name=ROL).exists()
    assert User.objects.filter(pk=cuenta.pk).exists()

    MigrationExecutor(connection).migrate(anterior)
    assert Role.objects.filter(name=ROL).exists()

    MigrationExecutor(connection).migrate(hojas)
    assert not Role.objects.filter(name=ROL).exists()
