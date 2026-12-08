"""Baja lógica reversible de las cuentas del rol retirado RESPONSABLE_DEPENDENCIA.

Contexto: el rol se retira del MVP por DEC-02, Opción A (DK-015). Antes de
retirar el rol de la autorización hay que dejar sin acceso a las cuentas que
lo tienen, sin borrar nada de su historia.

Modos:

- Simulación (por defecto): escribe un manifiesto JSON fuera del repositorio
  con las cuentas afectadas y sus registros relacionados, y muestra su
  SHA-256. No modifica la base de datos.
- ``--ejecutar --confirmar``: escribe el manifiesto y, en una transacción,
  desactiva las cuentas (``is_active=False``) y borra sus asignaciones del
  rol (``UserRole``). No cambia la contraseña ni borra notificaciones, retos
  MFA, eventos de autenticación, registros del dataset ni ningún otro dato.
  ``is_active=False`` ya bloquea el acceso por correo, los JWT emitidos antes,
  el restablecimiento de contraseña o del 2FA y los retos MFA.
- ``--revertir MANIFIESTO --confirmar``: reactiva las cuentas del manifiesto
  y recrea su asignación del rol. Solo tiene sentido mientras la fila
  ``Role`` del rol exista (antes de retirarlo de la autorización).

Ámbito: solo cuentas cuyo ÚNICO rol sea RESPONSABLE_DEPENDENCIA. Se excluyen,
y se informan, las que tengan otros roles o un 2FA confirmado.

El manifiesto no incluye contraseñas ni hashes, cédulas, ``token_hash``,
secretos TOTP, códigos de recuperación, IP, *user agent* ni el campo
``detalle`` de los eventos.
"""

import hashlib
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.authentication.adapters.models import (
    EventoAutenticacion,
    MfaChallenge,
    MfaDevice,
    Role,
    User,
    UserRole,
)
from apps.notificaciones.adapters.models import NotificacionInterna

ROL_RETIRADO = "RESPONSABLE_DEPENDENCIA"
VERSION_MANIFIESTO = 1


def _iso(valor):
    return valor.isoformat() if valor else None


def _raiz_repositorio() -> Path:
    # BASE_DIR = backend/src; la raíz del repositorio está dos niveles arriba.
    return Path(settings.BASE_DIR).resolve().parent.parent


def _validar_destino(ruta: str) -> Path:
    destino = Path(ruta).expanduser().resolve()
    if destino.is_relative_to(_raiz_repositorio()):
        raise CommandError(
            "El manifiesto debe guardarse fuera del repositorio (contiene "
            f"correos de cuentas): {destino}"
        )
    if destino.exists():
        raise CommandError(f"El manifiesto ya existe; no se sobrescribe: {destino}")
    if not destino.parent.is_dir():
        raise CommandError(f"No existe el directorio de destino: {destino.parent}")
    return destino


def _origen(user, registros_dataset) -> str:
    if registros_dataset:
        return "dataset seed_sgt_siaaf"
    if (user.email or "").startswith("sgtdemo."):
        return "seed_initial_data"
    return "otro"


def seleccionar_cuentas():
    """Devuelve (cuentas a retirar, excluidas con su motivo)."""
    candidatas = (
        User.objects.filter(role_assignments__role__name=ROL_RETIRADO)
        .distinct()
        .order_by("pk")
    )
    con_2fa = set(
        MfaDevice.objects.filter(
            user__in=candidatas, confirmed_at__isnull=False
        ).values_list("user_id", flat=True)
    )
    cuentas, excluidas = [], []
    for user in candidatas:
        otros_roles = sorted(
            user.role_assignments.exclude(role__name=ROL_RETIRADO).values_list(
                "role__name", flat=True
            )
        )
        if otros_roles:
            excluidas.append({"id": str(user.pk), "motivo": "tiene otros roles"})
        elif user.pk in con_2fa:
            excluidas.append({"id": str(user.pk), "motivo": "2FA confirmado"})
        else:
            cuentas.append(user)
    return cuentas, excluidas


def _registros_dataset(user):
    try:
        from apps.entorno_pruebas.adapters.models import RegistroDatasetSintetico
    except (ImportError, LookupError):  # app de entorno no instalada
        return []
    return [
        {"id": str(r.pk), "lote": r.lote, "objeto": r.objeto, "clave": r.clave}
        for r in RegistroDatasetSintetico.objects.filter(
            objeto="usuario", objeto_id=str(user.pk)
        ).order_by("clave")
    ]


def describir_cuenta(user) -> dict:
    registros = _registros_dataset(user)
    return {
        "id": str(user.pk),
        "usuario": user.username,
        "correo": user.email,
        "origen": _origen(user, registros),
        "fecha_alta": _iso(user.date_joined),
        "ultimo_acceso": _iso(user.last_login),
        "is_active": user.is_active,
        "user_role_ids": [
            str(pk)
            for pk in user.role_assignments.filter(
                role__name=ROL_RETIRADO
            ).values_list("pk", flat=True)
        ],
        "retos_mfa": [
            {
                "id": str(r.pk),
                "purpose": r.purpose,
                "created_at": _iso(r.created_at),
                "expires_at": _iso(r.expires_at),
                "consumed_at": _iso(r.consumed_at),
            }
            for r in MfaChallenge.objects.filter(user=user).order_by("created_at")
        ],
        "eventos_autenticacion": [
            {"id": str(e.pk), "tipo": e.tipo, "created_at": _iso(e.created_at)}
            for e in EventoAutenticacion.objects.filter(user=user).order_by(
                "created_at"
            )
        ],
        "notificaciones": [
            {
                "id": str(n.pk),
                "titulo": n.titulo,
                "expediente": (
                    n.expediente.numero_expediente if n.expediente_id else None
                ),
                "peticion_id": str(n.peticion_id) if n.peticion_id else None,
                "fecha_creacion": _iso(n.fecha_creacion),
                "leida": n.leida,
            }
            for n in NotificacionInterna.objects.filter(usuario_destino=user)
            .select_related("expediente")
            .order_by("fecha_creacion")
        ],
        "registro_dataset": registros,
    }


def escribir_manifiesto(destino: Path, modo: str, cuentas, excluidas) -> str:
    manifiesto = {
        "version": VERSION_MANIFIESTO,
        "rol": ROL_RETIRADO,
        "modo": modo,
        "generado_en": _iso(timezone.now()),
        "cuentas": [describir_cuenta(user) for user in cuentas],
        "excluidas": excluidas,
    }
    contenido = json.dumps(manifiesto, ensure_ascii=False, indent=2).encode("utf-8")
    with open(destino, "xb") as archivo:
        archivo.write(contenido)
    destino.chmod(0o600)
    return hashlib.sha256(contenido).hexdigest()


class Command(BaseCommand):
    help = (
        "Baja lógica reversible de las cuentas cuyo único rol es "
        "RESPONSABLE_DEPENDENCIA, con manifiesto de trazabilidad."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--manifiesto",
            help="Ruta del manifiesto JSON a escribir (fuera del repositorio).",
        )
        parser.add_argument(
            "--ejecutar",
            action="store_true",
            help="Aplica la baja lógica (requiere --confirmar).",
        )
        parser.add_argument(
            "--revertir",
            metavar="MANIFIESTO",
            help="Reactiva las cuentas de un manifiesto (requiere --confirmar).",
        )
        parser.add_argument(
            "--confirmar",
            action="store_true",
            help="Confirma --ejecutar o --revertir.",
        )

    def handle(self, *args, **opciones):
        if opciones["revertir"]:
            if opciones["ejecutar"] or opciones["manifiesto"]:
                raise CommandError(
                    "--revertir no se combina con --ejecutar ni --manifiesto."
                )
            if not opciones["confirmar"]:
                raise CommandError("--revertir requiere --confirmar.")
            return self._revertir(Path(opciones["revertir"]).expanduser())

        if not opciones["manifiesto"]:
            raise CommandError("Indica --manifiesto RUTA (fuera del repositorio).")
        if opciones["ejecutar"] and not opciones["confirmar"]:
            raise CommandError("--ejecutar requiere --confirmar.")
        destino = _validar_destino(opciones["manifiesto"])

        with transaction.atomic():
            cuentas, excluidas = seleccionar_cuentas()
            # Bloquea las filas para que el manifiesto describa exactamente lo
            # que se desactiva.
            ids = [u.pk for u in cuentas]
            list(User.objects.select_for_update().filter(pk__in=ids))
            modo = "ejecucion" if opciones["ejecutar"] else "simulacion"
            sha256 = escribir_manifiesto(destino, modo, cuentas, excluidas)
            if opciones["ejecutar"]:
                User.objects.filter(pk__in=ids).update(is_active=False)
                UserRole.objects.filter(
                    user_id__in=ids, role__name=ROL_RETIRADO
                ).delete()

        self.stdout.write(f"Manifiesto: {destino}")
        self.stdout.write(f"SHA-256: {sha256}")
        self.stdout.write(
            f"Cuentas {'retiradas' if opciones['ejecutar'] else 'que se retirarían'}: "
            f"{len(cuentas)}; excluidas: {len(excluidas)}."
        )
        if not opciones["ejecutar"]:
            self.stdout.write("Simulación: no se modificó la base de datos.")

    def _revertir(self, origen: Path):
        try:
            contenido = origen.read_bytes()
            manifiesto = json.loads(contenido)
        except (OSError, ValueError) as error:
            raise CommandError(f"No se pudo leer el manifiesto: {error}") from error
        if (
            manifiesto.get("rol") != ROL_RETIRADO
            or manifiesto.get("modo") != "ejecucion"
        ):
            raise CommandError(
                "El manifiesto no corresponde a una baja ejecutada de este rol."
            )
        try:
            rol = Role.objects.get(name=ROL_RETIRADO)
        except Role.DoesNotExist as error:
            raise CommandError(
                "El rol ya no existe en la base de datos; no se puede revertir."
            ) from error

        restauradas = 0
        with transaction.atomic():
            for cuenta in manifiesto.get("cuentas", []):
                user = (
                    User.objects.select_for_update().filter(pk=cuenta["id"]).first()
                )
                if user is None:
                    raise CommandError(f"La cuenta {cuenta['id']} ya no existe.")
                user.is_active = bool(cuenta["is_active"])
                user.save(update_fields=["is_active"])
                UserRole.objects.get_or_create(user=user, role=rol)
                restauradas += 1
        sha256 = hashlib.sha256(contenido).hexdigest()
        self.stdout.write(f"SHA-256 del manifiesto: {sha256}")
        self.stdout.write(f"Cuentas restauradas: {restauradas}.")
