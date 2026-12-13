"""Tareas pendientes de un expediente, derivadas de su estado real.

`sincronizar_tareas(expediente)` calcula qué debe hacer cada persona según el
estado del expediente, de sus peticiones y de su checklist, y ajusta los avisos:

- crea los que falten;
- actualiza el texto de los que siguen abiertos (p. ej. cuántos documentos
  faltan), sin duplicarlos;
- marca como atendidos los que ya no corresponden, los atienda quien los atienda.

Se llama al final de cada caso de uso que cambia el trámite, dentro de su
transacción y con el expediente bloqueado: así dos operaciones simultáneas no
crean el mismo aviso dos veces, y si la operación falla el aviso tampoco queda.

Los hechos que no piden ninguna acción se avisan aparte, con `informar`.
"""

from dataclasses import dataclass

from django.utils import timezone

from apps.notificaciones.adapters.models import NotificacionInterna
from apps.peticiones.adapters.models import ESTADO_SOLICITADO, PeticionDocumental

Tipo = NotificacionInterna.Tipo
SIN_DOCUMENTO = ("PENDIENTE", "SOLICITADO")


@dataclass(frozen=True)
class Tarea:
    usuario_id: object
    tipo: str
    titulo: str
    mensaje: str
    peticion_id: object = None

    @property
    def clave(self):
        return (self.usuario_id, self.tipo, self.peticion_id)


def informar(*, usuario, expediente, titulo, mensaje, peticion=None):
    """Aviso de un hecho que no requiere acción."""
    return NotificacionInterna.objects.create(
        usuario_destino=usuario,
        expediente=expediente,
        peticion=peticion,
        tipo=Tipo.INFORMATIVA,
        titulo=titulo,
        mensaje=mensaje,
    )


def sincronizar_tareas(expediente) -> None:
    esperadas = {tarea.clave: tarea for tarea in _tareas_esperadas(expediente)}
    abiertas = NotificacionInterna.objects.filter(
        expediente=expediente, atendida_en__isnull=True
    ).exclude(tipo__in=NotificacionInterna.TIPOS_SIN_TAREA)
    atendidas = []
    for aviso in abiertas:
        tarea = esperadas.pop(
            (aviso.usuario_destino_id, aviso.tipo, aviso.peticion_id), None
        )
        if tarea is None:
            atendidas.append(aviso.pk)
        elif (aviso.titulo, aviso.mensaje) != (tarea.titulo, tarea.mensaje):
            aviso.titulo, aviso.mensaje = tarea.titulo, tarea.mensaje
            aviso.save(update_fields=["titulo", "mensaje"])
    NotificacionInterna.objects.filter(pk__in=atendidas).update(
        atendida_en=timezone.now(), leida=True
    )
    NotificacionInterna.objects.bulk_create(
        NotificacionInterna(
            usuario_destino_id=tarea.usuario_id,
            expediente=expediente,
            peticion_id=tarea.peticion_id,
            tipo=tarea.tipo,
            titulo=tarea.titulo,
            mensaje=tarea.mensaje,
        )
        for tarea in esperadas.values()
    )


def _tareas_esperadas(expediente) -> list[Tarea]:
    constructor = {
        "BORRADOR": _en_borrador,
        "ENVIADA": _enviada,
        "EN_VERIFICACION": _en_verificacion,
        "OBSERVADA": _observada,
        "INFORME_EMITIDO": _con_informe,
    }.get(expediente.estado)
    return constructor(expediente) if constructor else []


def _en_borrador(expediente):
    numero, estudiante = expediente.numero_expediente, expediente.estudiante
    peticiones = _peticiones(expediente)
    faltan = [p for p in peticiones if p.estado_peticion in SIN_DOCUMENTO]
    if not faltan:
        return [
            Tarea(
                estudiante.pk,
                Tipo.ENVIAR_EXPEDIENTE,
                "Expediente listo para enviar",
                f"Los {len(peticiones)} documentos de {numero} están cargados. "
                "Envíe el expediente para iniciar su verificación.",
            )
        ]
    nombres = ", ".join(p.requisito.nombre for p in faltan)
    tareas = [
        Tarea(
            estudiante.pk,
            Tipo.DOCUMENTO_PENDIENTE,
            (
                "Documento pendiente de cargar"
                if len(faltan) == 1
                else "Documentos pendientes de cargar"
            ),
            f"Faltan {len(faltan)} de {len(peticiones)} documentos en {numero}: "
            f"{nombres}.",
        )
    ]
    secretarias = _personal(expediente, "SECRETARIA_CARRERA")
    for peticion in faltan:
        if (
            peticion.estado_peticion == ESTADO_SOLICITADO
            and peticion.dependencia_emisora == "SECRETARIA_CARRERA"
        ):
            tareas += [
                Tarea(
                    secretaria,
                    Tipo.SOLICITUD_EMISION,
                    f"Solicitud por atender: {peticion.requisito.nombre}",
                    f"{_nombre(estudiante)} solicitó este documento para {numero}. "
                    "Cárguelo en PDF.",
                    peticion.pk,
                )
                for secretaria in secretarias
            ]
    return tareas


def _enviada(expediente):
    return [
        Tarea(
            abogado,
            Tipo.INICIAR_VERIFICACION,
            "Expediente pendiente de verificación",
            f"{_nombre(expediente.estudiante)} envió {expediente.numero_expediente}. "
            "Inicie la verificación de sus requisitos.",
        )
        for abogado in _personal(expediente, "SECRETARIO_ABOGADO")
    ]


def _en_verificacion(expediente):
    numero, nombre = expediente.numero_expediente, _nombre(expediente.estudiante)
    pendientes = list(
        expediente.checklist_verificaciones.filter(estado_verificacion="PENDIENTE")
        .select_related("requisito")
        .order_by("requisito__codigo_requisito")
    )
    if not pendientes:
        return [
            Tarea(
                abogado,
                Tipo.EMITIR_INFORME,
                "Informe pendiente de elaboración",
                f"Todos los requisitos de {numero} ({nombre}) están verificados. "
                "Emita el informe de aptitud.",
            )
            for abogado in _personal(expediente, "SECRETARIO_ABOGADO")
        ]
    nombres = ", ".join(item.requisito.nombre for item in pendientes)
    return [
        Tarea(
            revisor,
            Tipo.REVISAR_REQUISITOS,
            (
                "Documento pendiente de revisión"
                if len(pendientes) == 1
                else "Documentos pendientes de revisión"
            ),
            f"{numero} ({nombre}) tiene {len(pendientes)} por revisar: {nombres}.",
        )
        for revisor in _personal(expediente, "SECRETARIO_ABOGADO", "ANALISTA_APOYO")
    ]


def _observada(expediente):
    """Puede corregir el estudiante o la Secretaría de su carrera (DEC-02)."""
    numero, estudiante = expediente.numero_expediente, expediente.estudiante
    observadas = [
        p for p in _peticiones(expediente) if p.estado_peticion == "OBSERVADO"
    ]
    destinatarios = {
        estudiante.pk: numero,
        **{
            secretaria: f"{numero} ({_nombre(estudiante)})"
            for secretaria in _personal(expediente, "SECRETARIA_CARRERA")
        },
    }
    tareas = []
    for peticion in observadas:
        observacion = (
            peticion.observaciones.filter(resuelta=False)
            .order_by("-fecha_registro")
            .first()
        )
        motivo = observacion.motivo_observacion if observacion else "Sin detalle."
        tareas += [
            Tarea(
                usuario,
                Tipo.DOCUMENTO_OBSERVADO,
                f"Documento por corregir: {peticion.requisito.nombre}",
                f"{referencia}. Motivo: {motivo}",
                peticion.pk,
            )
            for usuario, referencia in destinatarios.items()
        ]
    return tareas


def _con_informe(expediente):
    return [
        Tarea(
            decano,
            Tipo.DECLARAR_APTITUD,
            "Declaratoria pendiente",
            f"{expediente.numero_expediente} ({_nombre(expediente.estudiante)}) tiene "
            f"informe favorable ({expediente.numero_providencia}). Registre la "
            "declaratoria de aptitud.",
        )
        for decano in _personal(expediente, "DECANO")
    ]


def _peticiones(expediente):
    return list(
        PeticionDocumental.objects.filter(expediente=expediente)
        .select_related("requisito")
        .order_by("requisito__codigo_requisito")
    )


def _nombre(usuario) -> str:
    return usuario.get_full_name() or usuario.username


def _personal(expediente, *roles) -> list:
    """Cuentas activas con esos roles en la carrera o facultad del expediente."""
    from apps.authentication.adapters.models import User

    de_carrera = set(roles) <= {"SECRETARIA_CARRERA", "DIRECTOR_CARRERA"}
    ambito = (
        {"carrera_id": expediente.carrera_id}
        if de_carrera
        else {"facultad_id": expediente.facultad_id}
    )
    if None in ambito.values():
        return []
    return list(
        User.objects.filter(
            is_active=True, role_assignments__role__name__in=roles, **ambito
        )
        .distinct()
        .order_by("pk")
        .values_list("pk", flat=True)
    )
