"""Modelo de notificaciones internas in-app y bitácora de auditoría (DEC-01; T021/T037/T039).

Notificaciones 100% internas al sistema, sin uso de correo electronico.
Bitácora inmutable de auditoría en JSONB (T039).
"""
import uuid

from django.conf import settings
from django.db import models


class NotificacionInterna(models.Model):
    """Aviso para un usuario: una tarea pendiente, un mensaje o una información.

    Las tareas se cierran solas (`atendida_en`) cuando alguien las atiende; las
    gestiona `services/tareas.py`. `leida` solo indica si el usuario vio el aviso.
    """

    class Categoria(models.TextChoices):
        """Cómo se presenta el aviso. Se deriva del tipo, no se guarda."""

        MENSAJE = "MENSAJE", "Mensaje"
        DOCUMENTO = "DOCUMENTO", "Documento pendiente"
        TAREA = "TAREA", "Tarea pendiente"
        INFORMATIVA = "INFORMATIVA", "Información"

    class Tipo(models.TextChoices):
        MENSAJE_RECIBIDO = "MENSAJE_RECIBIDO", "Mensaje recibido"
        DOCUMENTO_PENDIENTE = "DOCUMENTO_PENDIENTE", "Documento por cargar"
        DOCUMENTO_OBSERVADO = "DOCUMENTO_OBSERVADO", "Documento por corregir"
        SOLICITUD_EMISION = "SOLICITUD_EMISION", "Solicitud por atender"
        ENVIAR_EXPEDIENTE = "ENVIAR_EXPEDIENTE", "Expediente por enviar"
        INICIAR_VERIFICACION = "INICIAR_VERIFICACION", "Verificación por iniciar"
        REVISAR_REQUISITOS = "REVISAR_REQUISITOS", "Documentos por revisar"
        EMITIR_INFORME = "EMITIR_INFORME", "Informe por emitir"
        DECLARAR_APTITUD = "DECLARAR_APTITUD", "Declaratoria por registrar"
        INFORMATIVA = "INFORMATIVA", "Información"

    TIPOS_SIN_TAREA = (Tipo.INFORMATIVA, Tipo.MENSAJE_RECIBIDO)
    _CATEGORIAS = {
        Tipo.MENSAJE_RECIBIDO: Categoria.MENSAJE,
        Tipo.DOCUMENTO_PENDIENTE: Categoria.DOCUMENTO,
        Tipo.DOCUMENTO_OBSERVADO: Categoria.DOCUMENTO,
        Tipo.SOLICITUD_EMISION: Categoria.DOCUMENTO,
        Tipo.INFORMATIVA: Categoria.INFORMATIVA,
    }

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    usuario_destino = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notificaciones_recibidas",
    )
    expediente = models.ForeignKey(
        "expedientes.ExpedienteTitulacion",
        on_delete=models.CASCADE,
        related_name="notificaciones",
        null=True,
        blank=True,
    )
    #: Solo en los avisos de mensaje recibido, que no tienen expediente.
    mensaje_interno = models.ForeignKey(
        "mensajeria.MensajeInterno",
        on_delete=models.CASCADE,
        related_name="+",
        null=True,
        blank=True,
    )
    peticion = models.ForeignKey(
        "peticiones.PeticionDocumental",
        on_delete=models.CASCADE,
        related_name="notificaciones",
        null=True,
        blank=True,
    )
    tipo = models.CharField(
        max_length=32, choices=Tipo.choices, default=Tipo.INFORMATIVA
    )
    titulo = models.CharField(max_length=255)
    mensaje = models.TextField()
    leida = models.BooleanField(default=False, db_index=True)
    fecha_creacion = models.DateTimeField(auto_now_add=True, db_index=True)
    #: Cuándo dejó de estar pendiente la tarea. Vacío en las que siguen abiertas
    #: y en los avisos informativos.
    atendida_en = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "notificaciones_notificacioninterna"
        indexes = [
            models.Index(
                fields=["usuario_destino", "leida"], name="idx_notif_usuario_leida"
            ),
            models.Index(
                fields=["usuario_destino", "fecha_creacion"],
                name="idx_notif_usuario_fecha",
            ),
            models.Index(fields=["expediente"], name="idx_notif_expediente"),
            models.Index(fields=["peticion"], name="idx_notif_peticion"),
        ]
        ordering = ["-fecha_creacion"]

    @property
    def categoria(self) -> str:
        return self._CATEGORIAS.get(self.tipo, self.Categoria.TAREA)

    @property
    def pendiente(self) -> bool:
        """Hay una tarea por hacer (no depende de que se haya leído)."""
        return self.atendida_en is None and self.tipo not in self.TIPOS_SIN_TAREA

    def __str__(self):
        return f"Notificacion {self.id} -> {self.usuario_destino} ({self.titulo})"


class EventoAuditoria(models.Model):
    """Bitácora inmutable de auditoría en JSONB (T039; Principio C-008).

    Registra automáticamente eventos de negocio y técnicos:
    - Cambios de estado de expediente
    - Evaluaciones de checklist
    - Cargas documentales
    - Emisiones de resoluciones (informe/declaratoria)

    Almacena el delta del cambio en formato JSONB para auditoría inmutable.
    """

    class Accion(models.TextChoices):
        EXPEDIENTE_CREADO = "EXPEDIENTE_CREADO", "Expediente creado"
        EXPEDIENTE_ENVIADO = "EXPEDIENTE_ENVIADO", "Expediente enviado"
        ESTADO_CAMBIADO = "ESTADO_CAMBIADO", "Estado de expediente cambiado"
        CHECKLIST_EVALUADO = "CHECKLIST_EVALUADO", "Checklist evaluado"
        OBSERVACION_REGISTRADA = "OBSERVACION_REGISTRADA", "Observación registrada"
        SUBSANACION_REALIZADA = "SUBSANACION_REALIZADA", "Subsanación realizada"
        DOCUMENTO_CARGADO = "DOCUMENTO_CARGADO", "Documento cargado"
        INFORME_EMITIDO = "INFORME_EMITIDO", "Informe legal emitido"
        DECLARATORIA_REGISTRADA = "DECLARATORIA_REGISTRADA", "Declaratoria registrada"
        EXPEDIENTE_CANCELADO = "EXPEDIENTE_CANCELADO", "Expediente cancelado"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    accion = models.CharField(
        max_length=32,
        choices=Accion.choices,
        db_index=True,
    )
    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="eventos_auditoria",
        help_text="Usuario que realizó la acción",
    )
    rol_usuario = models.CharField(
        max_length=32,
        help_text="Rol del usuario al momento de la acción",
    )
    expediente = models.ForeignKey(
        "expedientes.ExpedienteTitulacion",
        on_delete=models.PROTECT,
        related_name="eventos_auditoria",
        help_text="Expediente relacionado con el evento",
    )
    ip = models.GenericIPAddressField(
        null=True,
        blank=True,
        help_text="Dirección IP del usuario",
    )
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)
    detalles = models.JSONField(
        help_text="Detalles del evento en formato JSONB (delta del cambio, metadatos, etc.)"
    )

    class Meta:
        db_table = "notificaciones_eventoauditoria"
        indexes = [
            models.Index(
                fields=["expediente", "timestamp"], name="idx_audit_expediente_fecha"
            ),
            models.Index(fields=["usuario", "timestamp"], name="idx_audit_usuario_fecha"),
            models.Index(fields=["accion", "timestamp"], name="idx_audit_accion_fecha"),
            models.Index(fields=["timestamp"], name="idx_audit_fecha"),
        ]
        ordering = ["-timestamp"]

    def __str__(self):
        return f"Auditoria {self.id} -> {self.accion} by {self.usuario} on {self.expediente_id}"