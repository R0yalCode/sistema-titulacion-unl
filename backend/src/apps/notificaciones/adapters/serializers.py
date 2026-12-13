"""Serializadores DRF del módulo notificaciones (T038)."""

from rest_framework import serializers

from apps.notificaciones.adapters.models import NotificacionInterna


class NotificacionInternaSerializer(serializers.ModelSerializer):
    """Serializador de notificación interna."""

    expediente_numero = serializers.CharField(source="expediente.numero_expediente", read_only=True, allow_null=True)
    peticion_requisito_nombre = serializers.CharField(source="peticion.requisito.nombre", read_only=True, allow_null=True)

    categoria = serializers.ChoiceField(
        choices=NotificacionInterna.Categoria.choices, read_only=True
    )
    pendiente = serializers.BooleanField(read_only=True)

    class Meta:
        model = NotificacionInterna
        fields = [
            "id",
            "tipo",
            "categoria",
            "pendiente",
            "atendida_en",
            "expediente",
            "expediente_numero",
            "mensaje_interno",
            "peticion",
            "peticion_requisito_nombre",
            "titulo",
            "mensaje",
            "leida",
            "fecha_creacion",
        ]
        read_only_fields = fields


class NotificacionMarcarLeidaSerializer(serializers.Serializer):
    """Serializador para marcar notificación como leída."""

    pass  # No se requiere body, solo el ID en la URL