from rest_framework import serializers

from apps.authentication.adapters.models import User
from apps.mensajeria.adapters.models import MensajeInterno
from apps.mensajeria.services.mensajes import nombre_visible


class ParticipanteSerializer(serializers.ModelSerializer):
    """Lo mínimo para identificar a un compañero: sin correo ni cédula."""

    nombre = serializers.SerializerMethodField()
    roles = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "nombre", "roles"]

    def get_nombre(self, usuario) -> str:
        return nombre_visible(usuario)

    def get_roles(self, usuario) -> list[str]:
        return sorted(a.role.name for a in usuario.role_assignments.all())


class MensajeResumenSerializer(serializers.ModelSerializer):
    """Fila de una bandeja: sin el cuerpo del mensaje."""

    remitente = ParticipanteSerializer(read_only=True)
    destinatario = ParticipanteSerializer(read_only=True)
    propio = serializers.SerializerMethodField()

    class Meta:
        model = MensajeInterno
        fields = [
            "id",
            "conversacion",
            "remitente",
            "destinatario",
            "propio",
            "asunto",
            "enviado_en",
            "leido_en",
        ]
        read_only_fields = fields

    def get_propio(self, mensaje) -> bool:
        """Lo envió el usuario autenticado."""
        return mensaje.remitente_id == self.context["request"].user.pk


class MensajeSerializer(MensajeResumenSerializer):
    class Meta(MensajeResumenSerializer.Meta):
        fields = [*MensajeResumenSerializer.Meta.fields, "cuerpo"]
        read_only_fields = fields


class ResponderSerializer(serializers.Serializer):
    cuerpo = serializers.CharField(max_length=5000)


class EnviarSerializer(ResponderSerializer):
    destinatario = serializers.UUIDField()
    asunto = serializers.CharField(max_length=150)


class MarcarSerializer(serializers.Serializer):
    leido = serializers.BooleanField()
