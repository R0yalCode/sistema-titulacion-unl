"""Mensajería interna entre usuarios del sistema (DEC-01: nunca sale por correo).

El contenido solo lo leen el remitente y el destinatario: por eso el modelo no
se registra en la consola de administración ni se copia a la auditoría.
"""

import uuid

from django.conf import settings
from django.db import models
from django.db.models import F, Q


class MensajeInterno(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    #: Identificador del primer mensaje: agrupa un mensaje y sus respuestas.
    conversacion = models.UUIDField(db_index=True, editable=False)
    remitente = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="mensajes_enviados",
    )
    destinatario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="mensajes_recibidos",
    )
    asunto = models.CharField(max_length=150)
    cuerpo = models.TextField(max_length=5000)
    enviado_en = models.DateTimeField(auto_now_add=True)
    #: Vacío mientras el destinatario lo tenga pendiente de leer.
    leido_en = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "mensajeria_mensajeinterno"
        ordering = ("-enviado_en",)
        indexes = [
            models.Index(
                fields=["destinatario", "-enviado_en"], name="idx_msj_recibidos"
            ),
            models.Index(fields=["remitente", "-enviado_en"], name="idx_msj_enviados"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=~Q(remitente=F("destinatario")), name="msj_no_a_si_mismo"
            )
        ]

    def __str__(self):
        # Sin asunto ni cuerpo: este texto puede acabar en un registro.
        return f"Mensaje {self.pk}"
