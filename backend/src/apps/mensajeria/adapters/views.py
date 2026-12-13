"""API de mensajería interna.

- GET   /api/v1/mensajes/?carpeta=recibidos|enviados[&leido=false]
- POST  /api/v1/mensajes/                      {destinatario, asunto, cuerpo}
- GET   /api/v1/mensajes/destinatarios/?q=     usuarios a los que se puede escribir
- GET   /api/v1/mensajes/{id}/                 mensaje con su cuerpo
- PATCH /api/v1/mensajes/{id}/                 {leido}: solo el destinatario
- GET   /api/v1/mensajes/{id}/conversacion/    historial, del más antiguo al último
- POST  /api/v1/mensajes/{id}/responder/       {cuerpo}

Un mensaje ajeno responde 404, también para el Administrador.
"""

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import pagination, status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.authentication import JWTAuthentication

from apps.authentication.adapters.permissions import HasRolePermission
from apps.mensajeria.adapters.models import MensajeInterno
from apps.mensajeria.services import mensajes
from core.adapters.api_errors import SolicitudInvalidaAPI
from core.adapters.throttling import MutantOperationThrottle

from .serializers import (
    EnviarSerializer,
    MarcarSerializer,
    MensajeResumenSerializer,
    MensajeSerializer,
    ParticipanteSerializer,
    ResponderSerializer,
)

CARPETAS = {"recibidos": mensajes.recibidos, "enviados": mensajes.enviados}


class MensajesPagination(pagination.PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50


def _no_disponible():
    return SolicitudInvalidaAPI(
        "No se puede escribir a ese usuario: no existe o su cuenta no está activa.",
        code="destinatario_no_disponible",
    )


class MensajeViewSet(viewsets.GenericViewSet):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, HasRolePermission]
    throttle_classes = [MutantOperationThrottle]
    rbac_resource = "mensajes"
    pagination_class = MensajesPagination
    serializer_class = MensajeSerializer
    queryset = MensajeInterno.objects.none()

    def get_queryset(self):
        return mensajes.de_usuario(self.request.user).prefetch_related(
            "remitente__role_assignments__role", "destinatario__role_assignments__role"
        )

    def _paginar(self, consulta, serializador):
        pagina = self.paginate_queryset(consulta)
        datos = serializador(pagina, many=True, context={"request": self.request}).data
        return self.get_paginated_response(datos)

    def _salida(self, mensaje, estado=status.HTTP_200_OK):
        contexto = {"request": self.request}
        return Response(MensajeSerializer(mensaje, context=contexto).data, estado)

    @extend_schema(
        parameters=[
            OpenApiParameter("carpeta", enum=sorted(CARPETAS), default="recibidos"),
            OpenApiParameter("leido", bool),
        ],
        responses=MensajeResumenSerializer(many=True),
    )
    def list(self, request):
        carpeta = CARPETAS.get(request.query_params.get("carpeta", "recibidos"))
        if carpeta is None:
            raise SolicitudInvalidaAPI("Carpeta no válida.", code="carpeta_no_valida")
        consulta = self.get_queryset() & carpeta(request.user)
        leido = request.query_params.get("leido")
        if leido in ("true", "false"):
            consulta = consulta.filter(leido_en__isnull=leido == "false")
        return self._paginar(consulta, MensajeResumenSerializer)

    @extend_schema(request=EnviarSerializer, responses={201: MensajeSerializer})
    def create(self, request):
        entrada = EnviarSerializer(data=request.data)
        entrada.is_valid(raise_exception=True)
        datos = entrada.validated_data
        try:
            mensaje = mensajes.enviar(
                request.user, datos["destinatario"], datos["asunto"], datos["cuerpo"]
            )
        except mensajes.DestinatarioNoDisponible as error:
            raise _no_disponible() from error
        return self._salida(mensaje, status.HTTP_201_CREATED)

    def retrieve(self, request, pk=None):
        return self._salida(get_object_or_404(self.get_queryset(), pk=pk))

    @extend_schema(request=MarcarSerializer, responses=MensajeSerializer)
    def partial_update(self, request, pk=None):
        entrada = MarcarSerializer(data=request.data)
        entrada.is_valid(raise_exception=True)
        mensaje = get_object_or_404(
            self.get_queryset().filter(destinatario=request.user), pk=pk
        )
        mensajes.marcar(request.user, mensaje, leido=entrada.validated_data["leido"])
        return self._salida(mensaje)

    @extend_schema(responses=MensajeSerializer(many=True))
    def conversacion(self, request, pk=None):
        mensaje = get_object_or_404(self.get_queryset(), pk=pk)
        historial = mensajes.conversacion(request.user, mensaje).prefetch_related(
            "remitente__role_assignments__role", "destinatario__role_assignments__role"
        )
        contexto = {"request": request}
        return Response(MensajeSerializer(historial, many=True, context=contexto).data)

    @extend_schema(request=ResponderSerializer, responses={201: MensajeSerializer})
    def responder(self, request, pk=None):
        entrada = ResponderSerializer(data=request.data)
        entrada.is_valid(raise_exception=True)
        mensaje = get_object_or_404(self.get_queryset(), pk=pk)
        try:
            respuesta = mensajes.responder(
                request.user, mensaje, entrada.validated_data["cuerpo"]
            )
        except mensajes.DestinatarioNoDisponible as error:
            raise _no_disponible() from error
        return self._salida(respuesta, status.HTTP_201_CREATED)

    @extend_schema(
        parameters=[OpenApiParameter("q", str, description="Nombre o apellido")],
        responses=ParticipanteSerializer(many=True),
    )
    def destinatarios(self, request):
        busqueda = request.query_params.get("q", "")[:100]
        return self._paginar(
            mensajes.destinatarios(request.user, busqueda), ParticipanteSerializer
        )
