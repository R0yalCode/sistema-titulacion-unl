"""Caso de uso para peticion interna de certificados (T021; HU-002, RF-004).

Cambia el estado de la peticion de PENDIENTE a SOLICITADO y despacha
una NotificacionInterna al responsable de tramite de la peticion, dentro de
la carrera o facultad del expediente (DEC-01; DEC-02, Opcion A).
"""
from django.db import transaction
from django.utils import timezone

from apps.notificaciones.services.tareas import informar, sincronizar_tareas
from apps.peticiones.adapters.models import (
    ESTADO_PENDIENTE,
    ESTADO_SOLICITADO,
    PeticionDocumental,
)
from apps.expedientes.adapters.models import ExpedienteTitulacion


class PeticionNoEncontradaError(Exception):
    """La peticion no existe o no pertenece al expediente."""


class EstadoPeticionInvalidoError(Exception):
    """La peticion no esta en estado PENDIENTE."""


class ExpedienteEstadoInvalidoError(Exception):
    """El expediente no esta en BORRADOR u OBSERVADA."""


class UsuarioNoAutorizadoError(Exception):
    """El usuario no puede solicitar la emision de esta peticion."""


class UsuarioEmisorNoEncontradoError(Exception):
    """No se encontro usuario de la dependencia emisora para notificar."""


def execute(usuario, peticion_id):
    """Ejecuta la peticion interna de emision de certificado."""
    with transaction.atomic():
        # Orden de bloqueo canónico (PLB-E1-04 + O-2, plan §4.2): expediente
        # y después petición. Antes no había bloqueo: el estado de la
        # petición podía perderse frente a una carga concurrente.
        expediente_id = (
            PeticionDocumental.objects.filter(pk=peticion_id)
            .values_list("expediente_id", flat=True)
            .first()
        )
        if expediente_id is None:
            raise PeticionNoEncontradaError("La peticion documental no existe.")
        expediente = ExpedienteTitulacion.objects.select_for_update().get(
            pk=expediente_id
        )
        try:
            peticion = (
                PeticionDocumental.objects.select_for_update(of=("self",))
                .select_related("requisito")
                .get(pk=peticion_id, expediente_id=expediente_id)
            )
        except PeticionDocumental.DoesNotExist:
            raise PeticionNoEncontradaError("La peticion documental no existe.")
        peticion.expediente = expediente

        if expediente.estado not in (
            ExpedienteTitulacion.ESTADO_BORRADOR,
            ExpedienteTitulacion.ESTADO_OBSERVADA,
        ):
            raise ExpedienteEstadoInvalidoError(
                "Solo se pueden solicitar emisiones con el expediente en "
                f"BORRADOR u OBSERVADA (estado actual: {expediente.estado})."
            )

        if peticion.estado_peticion != ESTADO_PENDIENTE:
            raise EstadoPeticionInvalidoError(
                f"La peticion ya fue solicitada o procesada "
                f"(estado actual: {peticion.estado_peticion})."
            )

        if not (usuario == expediente.estudiante or usuario.has_role("SECRETARIA_CARRERA")):
            raise UsuarioNoAutorizadoError(
                "Solo el estudiante propietario o la Secretaria de Carrera "
                "pueden solicitar la emision de este certificado."
            )

        peticion.estado_peticion = ESTADO_SOLICITADO
        peticion.fecha_solicitud = timezone.now()
        peticion.save(update_fields=["estado_peticion", "fecha_solicitud", "fecha_actualizacion"])

        # Sin responsable de trámite en el ámbito no hay solicitud (H-27).
        responsable = obtener_usuario_emisor(peticion.dependencia_emisora, expediente)
        sincronizar_tareas(expediente)
        if peticion.dependencia_emisora != "SECRETARIA_CARRERA":
            # Solo la Secretaría carga documentos en el MVP (DEC-02): para los
            # demás responsables es un aviso, no una tarea.
            informar(
                usuario=responsable,
                expediente=expediente,
                peticion=peticion,
                titulo=f"Documento solicitado: {peticion.requisito.nombre}",
                mensaje=(
                    f"{expediente.estudiante.get_full_name() or expediente.estudiante.username} "
                    f"necesita este documento para {expediente.numero_expediente}. "
                    "Lo cargará el estudiante cuando lo reciba."
                ),
            )

        return peticion


#: Roles que tramitan peticiones en el ámbito de la carrera del expediente.
ROLES_AMBITO_CARRERA = frozenset({"SECRETARIA_CARRERA", "DIRECTOR_CARRERA"})
#: Roles que tramitan peticiones en el ámbito de la facultad del expediente.
ROLES_AMBITO_FACULTAD = frozenset({"SECRETARIO_ABOGADO", "ANALISTA_APOYO", "DECANO"})


def obtener_usuario_emisor(dependencia_emisora, expediente):
    """Devuelve el responsable de trámite que recibe la solicitud de emisión.

    DEC-02, Opción A: se notifica a un usuario activo con el rol de la
    petición dentro del ámbito del expediente (su carrera o su facultad).
    No se busca fuera de ese ámbito (H-27): un aviso con datos del
    estudiante no debe llegar a otra carrera o facultad. Un rol sin ámbito
    conocido no tiene destinatario. Sin destinatario se lanza
    `UsuarioEmisorNoEncontradoError` y la solicitud no se registra.
    """
    from apps.authentication.adapters.models import User

    if dependencia_emisora in ROLES_AMBITO_CARRERA:
        filtro_ambito = {"carrera_id": expediente.carrera_id}
    elif dependencia_emisora in ROLES_AMBITO_FACULTAD:
        filtro_ambito = {"facultad_id": expediente.facultad_id}
    else:
        filtro_ambito = None

    usuario = None
    if filtro_ambito is not None:
        usuario = (
            User.objects.filter(
                role_assignments__role__name=dependencia_emisora,
                is_active=True,
                **filtro_ambito,
            )
            .distinct()
            .order_by("pk")
            .first()
        )

    if usuario is None:
        raise UsuarioEmisorNoEncontradoError(
            f"Sin usuario activo con rol {dependencia_emisora} en la carrera o "
            "facultad del expediente para recibir la solicitud."
        )

    return usuario