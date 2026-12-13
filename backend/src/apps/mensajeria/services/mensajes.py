"""Casos de uso de la mensajería interna.

Regla del responsable (2026-12-12): cualquier usuario activo puede escribir a
cualquier otro, sin límite de rol, carrera ni facultad. Solo el remitente y el
destinatario leen un mensaje; todas las consultas parten de `de_usuario`.
"""

from django.db import transaction
from django.db.models import Q, QuerySet, Value
from django.db.models.functions import Lower, Replace
from django.utils import timezone

from apps.authentication.adapters.models import User
from apps.mensajeria.adapters.models import MensajeInterno
from apps.notificaciones.adapters.models import NotificacionInterna

_TILDES = str.maketrans("áéíóúüñÁÉÍÓÚÜÑ", "aeiouunAEIOUUN")


class DestinatarioNoDisponible(Exception):
    """No existe, está inactivo, no tiene rol o es el propio remitente."""


def destinatarios(usuario, busqueda: str = "") -> QuerySet:
    """Usuarios activos con algún rol, por nombre y apellido (sin tildes).

    Una cuenta sin rol no puede entrar a la aplicación ni leer un mensaje.
    """
    consulta = (
        User.objects.filter(is_active=True, role_assignments__isnull=False)
        .exclude(pk=usuario.pk)
        .prefetch_related("role_assignments__role")
        .annotate(_n=_sin_tildes("first_name"), _a=_sin_tildes("last_name"))
        .distinct()
        .order_by("_n", "_a", "pk")
    )
    for termino in busqueda.translate(_TILDES).lower().split():
        consulta = consulta.filter(Q(_n__contains=termino) | Q(_a__contains=termino))
    return consulta


def _sin_tildes(campo):
    # Con funciones comunes a PostgreSQL y SQLite, sin extensiones.
    expresion = campo
    for codigo, base in _TILDES.items():
        expresion = Replace(expresion, Value(chr(codigo)), Value(chr(base)))
    return Lower(expresion)


def de_usuario(usuario) -> QuerySet:
    """Los únicos mensajes que existen para el usuario: los suyos."""
    return MensajeInterno.objects.filter(
        Q(remitente=usuario) | Q(destinatario=usuario)
    ).select_related("remitente", "destinatario")


def recibidos(usuario) -> QuerySet:
    return de_usuario(usuario).filter(destinatario=usuario)


def enviados(usuario) -> QuerySet:
    return de_usuario(usuario).filter(remitente=usuario)


def conversacion(usuario, mensaje) -> QuerySet:
    return (
        de_usuario(usuario)
        .filter(conversacion=mensaje.conversacion)
        .order_by("enviado_en")
    )


def enviar(remitente, destinatario_id, asunto: str, cuerpo: str) -> MensajeInterno:
    destinatario = destinatarios(remitente).filter(pk=destinatario_id).first()
    if destinatario is None:
        raise DestinatarioNoDisponible
    return _guardar(remitente, destinatario, asunto, cuerpo)


def responder(usuario, mensaje: MensajeInterno, cuerpo: str) -> MensajeInterno:
    """Responde al otro participante, en la misma conversación."""
    otro_id = (
        mensaje.remitente_id
        if mensaje.destinatario_id == usuario.pk
        else mensaje.destinatario_id
    )
    otro = destinatarios(usuario).filter(pk=otro_id).first()
    if otro is None:
        raise DestinatarioNoDisponible
    asunto = mensaje.asunto
    if not asunto.startswith("Re: "):
        asunto = f"Re: {asunto}"[: MensajeInterno._meta.get_field("asunto").max_length]
    return _guardar(usuario, otro, asunto, cuerpo, mensaje.conversacion)


@transaction.atomic
def _guardar(remitente, destinatario, asunto, cuerpo, conversacion_id=None):
    mensaje = MensajeInterno(
        remitente=remitente, destinatario=destinatario, asunto=asunto, cuerpo=cuerpo
    )
    mensaje.conversacion = conversacion_id or mensaje.pk
    mensaje.save()
    NotificacionInterna.objects.create(
        usuario_destino=destinatario,
        mensaje_interno=mensaje,
        tipo=NotificacionInterna.Tipo.MENSAJE_RECIBIDO,
        titulo=f"Mensaje de {nombre_visible(remitente)}",
        mensaje=asunto,
    )
    return mensaje


@transaction.atomic
def marcar(usuario, mensaje: MensajeInterno, *, leido: bool) -> None:
    """Solo cambia lo recibido por el usuario, junto con su notificación."""
    ahora = timezone.now()
    cambiados = recibidos(usuario).filter(pk=mensaje.pk, leido_en__isnull=leido)
    if cambiados.update(leido_en=ahora if leido else None):
        NotificacionInterna.objects.filter(
            usuario_destino=usuario, mensaje_interno=mensaje
        ).update(leida=leido, atendida_en=ahora if leido else None)
    mensaje.refresh_from_db()


def nombre_visible(usuario) -> str:
    return usuario.get_full_name() or usuario.username
