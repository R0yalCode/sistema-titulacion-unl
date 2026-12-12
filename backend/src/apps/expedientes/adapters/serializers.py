"""Serializadores DRF del modulo expedientes (T015/T016; HU-001, HU-004)."""

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.academico.adapters.models import Carrera
from apps.authentication.adapters.models import User
from apps.authentication.adapters.permissions import get_granted_scopes
from apps.expedientes.adapters.models import ExpedienteTitulacion
from apps.peticiones.adapters.models import DocumentoEntregado, PeticionDocumental


class PeticionInicializadaSerializer(serializers.ModelSerializer):
    requisito_codigo = serializers.CharField(source="requisito.codigo_requisito")
    requisito_nombre = serializers.CharField(source="requisito.nombre")

    class Meta:
        model = PeticionDocumental
        fields = [
            "id",
            "requisito_codigo",
            "requisito_nombre",
            "estado_peticion",
            "dependencia_emisora",
        ]


class CrearExpedienteSerializer(serializers.Serializer):
    """Entrada del caso de uso (HU-001/RF-001): cuerpo vacío `{}`.

    El estudiante es el usuario autenticado; la carrera y la facultad se
    obtienen de su perfil académico validado en el servidor. Enviar
    `carrera_id`, `facultad_id` o `estudiante_id` responde 400
    `campo_no_permitido`.
    """


class ExpedienteBorradorSerializer(serializers.ModelSerializer):
    """Salida 201: objeto expediente con sus 5 peticiones inicializadas."""

    estudiante_id = serializers.UUIDField(format="hex_verbose")
    carrera_id = serializers.UUIDField(format="hex_verbose")
    peticiones = PeticionInicializadaSerializer(
        many=True,
        read_only=True,
        source="peticiones_documentales",
    )

    class Meta:
        model = ExpedienteTitulacion
        fields = [
            "id",
            "numero_expediente",
            "estudiante_id",
            "carrera_id",
            "estado",
            "activa",
            "fecha_creacion",
            "peticiones",
        ]
        read_only_fields = fields


class ExpedienteEnviadoSerializer(serializers.ModelSerializer):
    """Salida 200 de `POST /api/v1/expedientes/{id}/enviar/` (CA-001)."""

    estudiante_id = serializers.UUIDField(format="hex_verbose")
    carrera_id = serializers.UUIDField(format="hex_verbose")
    peticiones = PeticionInicializadaSerializer(
        many=True,
        read_only=True,
        source="peticiones_documentales",
    )

    class Meta:
        model = ExpedienteTitulacion
        fields = [
            "id",
            "numero_expediente",
            "estudiante_id",
            "carrera_id",
            "estado",
            "activa",
            "fecha_creacion",
            "fecha_recepcion",
            "numero_providencia",
            "fecha_limite_atencion",
            "dias_laborables_acumulados",
            "peticiones",
        ]
        read_only_fields = fields


class DocumentoVigenteSerializer(serializers.ModelSerializer):
    subido_por = serializers.SerializerMethodField()

    class Meta:
        model = DocumentoEntregado
        fields = ["version", "nombre_original", "fecha_carga", "subido_por"]
        read_only_fields = fields

    def get_subido_por(self, documento) -> str:
        return documento.subido_por.get_full_name() or documento.subido_por.username


class ObservacionPendienteSerializer(serializers.Serializer):
    """Qué corregir y dónde (`POST /checklist/{checklist_id}/subsanar/`).

    Nunca incluye quién registró la observación.
    """

    motivo = serializers.CharField()
    fecha = serializers.DateTimeField()
    checklist_id = serializers.UUIDField(allow_null=True)


class PeticionDetalleSerializer(PeticionInicializadaSerializer):
    documento = serializers.SerializerMethodField()
    observacion = serializers.SerializerMethodField()

    class Meta(PeticionInicializadaSerializer.Meta):
        fields = [
            *PeticionInicializadaSerializer.Meta.fields,
            "documento",
            "observacion",
        ]

    @extend_schema_field(DocumentoVigenteSerializer(allow_null=True))
    def get_documento(self, peticion):
        vigente = next(
            (d for d in peticion.documentos_entregados.all() if d.es_vigente), None
        )
        return DocumentoVigenteSerializer(vigente).data if vigente else None

    @extend_schema_field(ObservacionPendienteSerializer(allow_null=True))
    def get_observacion(self, peticion):
        pendiente = next(
            (o for o in peticion.observaciones.all() if not o.resuelta), None
        )
        if pendiente is None:
            return None
        items = {
            item.requisito_id: item.pk
            for item in peticion.expediente.checklist_verificaciones.all()
        }
        return ObservacionPendienteSerializer(
            {
                "motivo": pendiente.motivo_observacion,
                "fecha": pendiente.fecha_registro,
                "checklist_id": items.get(peticion.requisito_id),
            }
        ).data


class EstudianteSerializer(serializers.ModelSerializer):
    nombre = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "nombre", "cedula", "email"]
        read_only_fields = fields

    def get_nombre(self, usuario) -> str:
        return usuario.get_full_name() or usuario.username


class ResolucionSerializer(serializers.Serializer):
    """Resolución emitida que el usuario puede leer."""

    tipo = serializers.ChoiceField(choices=["informe", "memorando"])
    numero = serializers.CharField()
    fecha = serializers.DateTimeField()


class ExpedienteDetalleSerializer(serializers.ModelSerializer):
    """Detalle completo del expediente para GET /api/v1/expedientes/{id}/ (T018; EX-003, CA-008)."""

    estudiante = EstudianteSerializer(read_only=True)
    carrera_nombre = serializers.SerializerMethodField()
    facultad_nombre = serializers.SerializerMethodField()
    resoluciones = serializers.SerializerMethodField()

    estudiante_id = serializers.UUIDField(format="hex_verbose")
    carrera_id = serializers.UUIDField(format="hex_verbose")
    facultad_id = serializers.UUIDField(format="hex_verbose")
    peticiones = serializers.SerializerMethodField()

    class Meta:
        model = ExpedienteTitulacion
        fields = [
            "id",
            "numero_expediente",
            "estudiante_id",
            "estudiante",
            "carrera_id",
            "carrera_nombre",
            "facultad_id",
            "facultad_nombre",
            "estado",
            "activa",
            "fecha_creacion",
            "fecha_recepcion",
            "numero_providencia",
            "fecha_limite_atencion",
            "dias_laborables_acumulados",
            "peticiones",
            "resoluciones",
        ]
        read_only_fields = fields

    @extend_schema_field(PeticionDetalleSerializer(many=True))
    def get_peticiones(self, expediente):
        peticiones = (
            expediente.peticiones_documentales.select_related("requisito", "expediente")
            .prefetch_related(
                "documentos_entregados__subido_por",
                "observaciones",
                "expediente__checklist_verificaciones",
            )
            .order_by("requisito__codigo_requisito")
        )
        return PeticionDetalleSerializer(peticiones, many=True).data

    def _carrera(self, expediente):
        if not hasattr(expediente, "_carrera_catalogo"):
            expediente._carrera_catalogo = (
                Carrera.objects.select_related("facultad")
                .filter(pk=expediente.carrera_id)
                .first()
            )
        return expediente._carrera_catalogo

    def get_carrera_nombre(self, expediente) -> str | None:
        carrera = self._carrera(expediente)
        return carrera.nombre if carrera else None

    def get_facultad_nombre(self, expediente) -> str | None:
        carrera = self._carrera(expediente)
        return carrera.facultad.nombre if carrera else None

    @extend_schema_field(ResolucionSerializer(many=True))
    def get_resoluciones(self, expediente):
        usuario = self.context["request"].user
        emitidas = []
        informe = getattr(expediente, "informe_aptitud", None)
        if informe and get_granted_scopes(usuario, "resoluciones:informe", "GET"):
            emitidas.append(("informe", informe.numero_providencia, informe.fecha_emision))
        memorando = getattr(expediente, "declaratoria_aptitud", None)
        if memorando and get_granted_scopes(usuario, "resoluciones:memorando", "GET"):
            emitidas.append(
                ("memorando", memorando.numero_memorando, memorando.fecha_declaratoria)
            )
        return ResolucionSerializer(
            [{"tipo": t, "numero": n, "fecha": f} for t, n, f in emitidas], many=True
        ).data


class BandejaExpedienteSerializer(serializers.ModelSerializer):
    """Item de la bandeja operativa (T017; HU-005, RF-012)."""

    estudiante_id = serializers.UUIDField(format="hex_verbose")
    estudiante_nombre = serializers.SerializerMethodField()
    carrera_nombre = serializers.CharField(read_only=True, allow_null=True)
    documentos_total = serializers.IntegerField(read_only=True)
    documentos_cargados = serializers.IntegerField(read_only=True)
    por_atender = serializers.IntegerField(
        read_only=True,
        help_text="Solicitudes y correcciones que la Secretaría puede atender.",
    )

    class Meta:
        model = ExpedienteTitulacion
        fields = [
            "id",
            "numero_expediente",
            "estudiante_id",
            "estudiante_nombre",
            "carrera_id",
            "carrera_nombre",
            "facultad_id",
            "estado",
            "documentos_total",
            "documentos_cargados",
            "por_atender",
            "fecha_creacion",
            "fecha_recepcion",
            "numero_providencia",
            "fecha_limite_atencion",
        ]
        read_only_fields = fields

    def get_estudiante_nombre(self, expediente) -> str:
        estudiante = expediente.estudiante
        return estudiante.get_full_name() or estudiante.username

