"""Retira las cuentas de prueba y todo lo que depende de ellas.

Solo cuenta como prueba lo que se puede demostrar: las cuentas marcadas en
`RegistroDatasetSintetico` o con correo `sgtdemo.*`. Los superusuarios siempre
se conservan. Si hay cualquier otra cuenta, o un registro que se conservaría
dependiendo de una cuenta de prueba, se detiene sin cambiar nada.

Borra con `_raw_delete` en orden de dependencias: no carga columnas que la base
aún no tenga (puede usarse antes de migrar) y las claves foráneas de la base
impiden, al confirmar, que quede un registro huérfano.
"""

import re
from dataclasses import dataclass, field
from pathlib import Path

from django.contrib.admin.models import LogEntry
from django.db import transaction
from django.db.models import Q

from apps.academico.adapters.models import EventoCatalogoAcademico, PerfilSGASimulado
from apps.authentication.adapters.models import (
    EventoAutenticacion,
    MfaChallenge,
    MfaDevice,
    MfaRecoveryCode,
    TrustedDevice,
    User,
    UserRole,
)
from apps.entorno_pruebas.adapters.models import RegistroDatasetSintetico
from apps.entorno_pruebas.dataset import PREFIJO_CORREO_LOCAL
from apps.expedientes.adapters.models import ExpedienteTitulacion, HistorialEstado
from apps.mensajeria.adapters.models import MensajeInterno
from apps.notificaciones.adapters.models import EventoAuditoria, NotificacionInterna
from apps.peticiones.adapters.management.commands.reconciliar_archivos import (
    rutas_referenciadas,
)
from apps.peticiones.adapters.models import DocumentoEntregado, PeticionDocumental
from apps.resoluciones.adapters.models import DeclaratoriaAptitud, InformeAptitud
from apps.verificacion.adapters.models import (
    ChecklistVerification,
    ObservacionAccionable,
)
from core.adapters.local_storage import raiz_privada

#: Únicas carpetas en las que se buscan archivos sin registro.
CARPETAS = re.compile(r"^(expedientes/\d{4}/[0-9a-f-]{36}/|resoluciones/)[^/]+$")


class LimpiezaNoSegura(Exception):
    """Hay datos que no se pueden atribuir a las pruebas: decide una persona."""


@dataclass
class Plan:
    usuarios: list = field(default_factory=list)  # pk
    expedientes: list = field(default_factory=list)  # pk
    conservadas: list = field(default_factory=list)  # nombres de usuario
    consultas: list = field(default_factory=list)  # (etiqueta, queryset) en orden

    def conteos(self) -> dict:
        return {etiqueta: consulta.count() for etiqueta, consulta in self.consultas}


def planificar() -> Plan:
    marcadas = set(
        RegistroDatasetSintetico.objects.filter(objeto="usuario").values_list(
            "objeto_id", flat=True
        )
    )
    plan, desconocidas, cedulas = Plan(), [], []
    for pk, usuario, correo, cedula, es_super in User.objects.values_list(
        "pk", "username", "email", "cedula", "is_superuser"
    ):
        if es_super:
            plan.conservadas.append(usuario)
        elif str(pk) in marcadas or correo.startswith(f"{PREFIJO_CORREO_LOCAL}."):
            plan.usuarios.append(pk)
            if cedula:
                cedulas.append(cedula)
        else:
            desconocidas.append(usuario)
    if desconocidas:
        raise LimpiezaNoSegura(
            "No se puede demostrar que estas cuentas sean de prueba: "
            + ", ".join(sorted(desconocidas))
        )

    usuarios = plan.usuarios
    plan.expedientes = list(
        ExpedienteTitulacion.objects.filter(estudiante__in=usuarios).values_list(
            "pk", flat=True
        )
    )
    _exigir_que_lo_conservado_no_dependa(plan)

    exp = Q(expediente__in=plan.expedientes)
    perfiles = PerfilSGASimulado.objects.filter(identificacion__in=cedulas)
    ids_marcados = [
        str(pk)
        for pk in (*usuarios, *plan.expedientes, *perfiles.values_list("pk", flat=True))
    ]
    peticiones = PeticionDocumental.objects.filter(exp)
    plan.consultas = [
        ("observaciones", ObservacionAccionable.objects.filter(exp)),
        ("checklist", ChecklistVerification.objects.filter(exp)),
        (
            "notificaciones",
            NotificacionInterna.objects.filter(
                exp
                | Q(usuario_destino__in=usuarios)
                | Q(mensaje_interno__remitente__in=usuarios)
            ),
        ),
        (
            "mensajes",
            MensajeInterno.objects.filter(
                Q(remitente__in=usuarios) | Q(destinatario__in=usuarios)
            ),
        ),
        (
            "eventos de auditoría",
            EventoAuditoria.objects.filter(exp | Q(usuario__in=usuarios)),
        ),
        ("declaratorias", DeclaratoriaAptitud.objects.filter(exp)),
        ("informes", InformeAptitud.objects.filter(exp)),
        ("historial de estados", HistorialEstado.objects.filter(exp)),
        ("documentos", DocumentoEntregado.objects.filter(peticion__in=peticiones)),
        ("peticiones", peticiones),
        ("expedientes", ExpedienteTitulacion.objects.filter(pk__in=plan.expedientes)),
        ("códigos de recuperación", MfaRecoveryCode.objects.filter(user__in=usuarios)),
        ("retos MFA", MfaChallenge.objects.filter(user__in=usuarios)),
        ("autenticadores", MfaDevice.objects.filter(user__in=usuarios)),
        ("dispositivos de confianza", TrustedDevice.objects.filter(user__in=usuarios)),
        (
            "eventos de autenticación",
            EventoAutenticacion.objects.filter(user__in=usuarios),
        ),
        ("registro del admin", LogEntry.objects.filter(user__in=usuarios)),
        (
            "eventos del catálogo",
            EventoCatalogoAcademico.objects.filter(
                Q(actor__in=usuarios) | Q(objeto_id__in=ids_marcados)
            ),
        ),
        ("perfiles MockSGA", perfiles),
        (
            "marcas del dataset",
            RegistroDatasetSintetico.objects.filter(objeto_id__in=ids_marcados),
        ),
        ("roles asignados", UserRole.objects.filter(user__in=usuarios)),
        ("grupos", User.groups.through.objects.filter(user__in=usuarios)),
        ("permisos", User.user_permissions.through.objects.filter(user__in=usuarios)),
        ("cuentas", User.objects.filter(pk__in=usuarios)),
    ]
    return plan


def _exigir_que_lo_conservado_no_dependa(plan):
    ajenos = ~Q(expediente__in=plan.expedientes)
    usuarios = plan.usuarios
    dependencias = {
        "historial": HistorialEstado.objects.filter(
            ajenos, registrado_por__in=usuarios
        ),
        "documentos": DocumentoEntregado.objects.filter(
            ~Q(peticion__expediente__in=plan.expedientes), subido_por__in=usuarios
        ),
        "checklist": ChecklistVerification.objects.filter(
            ajenos, evaluado_por__in=usuarios
        ),
        "observaciones": ObservacionAccionable.objects.filter(
            ajenos, registrada_por__in=usuarios
        ),
        "informes": InformeAptitud.objects.filter(ajenos, emisor__in=usuarios),
        "declaratorias": DeclaratoriaAptitud.objects.filter(
            ajenos, decano__in=usuarios
        ),
        # Auditoría de un expediente que se conserva, hecha por una cuenta de prueba.
        "auditoría": EventoAuditoria.objects.filter(
            ajenos, usuario__in=usuarios, expediente__isnull=False
        ),
    }
    bloqueos = [nombre for nombre, qs in dependencias.items() if qs.exists()]
    if bloqueos:
        raise LimpiezaNoSegura(
            "Hay expedientes que se conservarían con registros de cuentas de "
            f"prueba ({', '.join(bloqueos)})."
        )


def ejecutar(plan: Plan) -> dict:
    """Borra los registros del plan en una transacción. No toca archivos."""
    borrados = {}
    with transaction.atomic():
        for etiqueta, consulta in plan.consultas:
            # Los filtros por subconsulta se resuelven antes de vaciar su origen.
            ids = list(consulta.values_list("pk", flat=True))
            modelo = consulta.model._base_manager
            borrados[etiqueta] = (
                modelo.filter(pk__in=ids)._raw_delete(modelo.db) if ids else 0
            )
    return borrados


def archivos_sin_registro() -> list[Path]:
    """Archivos privados que ningún registro de la base referencia."""
    raiz = raiz_privada()
    referenciados, _ = rutas_referenciadas(raiz)
    referenciados |= _fotos_referenciadas()
    return sorted(
        ruta
        for ruta in raiz.rglob("*")
        if ruta.is_file()
        and not ruta.is_symlink()
        and CARPETAS.match(relativa := ruta.relative_to(raiz).as_posix())
        and relativa not in referenciados
    )


def fotos_sin_registro() -> list[Path]:
    raiz = raiz_privada()
    referenciadas = _fotos_referenciadas()
    return sorted(
        ruta
        for ruta in (raiz / "perfiles").glob("*")
        if ruta.is_file() and ruta.relative_to(raiz).as_posix() not in referenciadas
    )


def _fotos_referenciadas() -> set[str]:
    return set(
        User.objects.exclude(foto_perfil="").values_list("foto_perfil", flat=True)
    )


def borrar_archivos(rutas: list[Path]) -> tuple[int, int]:
    """Borra los archivos y las carpetas que queden vacías. (cantidad, bytes)."""
    raiz = raiz_privada()
    total = 0
    for ruta in rutas:
        total += ruta.stat().st_size
        ruta.unlink()
        for carpeta in ruta.parents:
            if carpeta == raiz or any(carpeta.iterdir()):
                break
            carpeta.rmdir()
    return len(rutas), total
