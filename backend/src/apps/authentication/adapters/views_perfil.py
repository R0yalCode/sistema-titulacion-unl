"""API del perfil personalizable del usuario autenticado (P4).

- GET   /api/v1/auth/perfil/        datos propios (solo lectura los institucionales)
- PATCH /api/v1/auth/perfil/        {"accesorio": "<id>" | null, "banner": "<id>" | null}
                                    (uno o ambos; lo omitido no cambia)
- GET   /api/v1/auth/perfil/foto/   la fotografía propia (image/webp)
- PUT   /api/v1/auth/perfil/foto/   multipart, campo "foto" (JPEG, PNG o WebP)
- DELETE /api/v1/auth/perfil/foto/  quita la fotografía

Ninguna ruta recibe identificadores: todo se resuelve sobre `request.user`.
Celda RBAC `auth:perfil` (alcance propio para los siete roles) y tasa de
operaciones mutantes compartida (VULN-001).
"""

from django.http import FileResponse
from drf_spectacular.utils import OpenApiTypes, extend_schema, extend_schema_field
from rest_framework import serializers, status
from rest_framework.parsers import JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from apps.authentication.domain.accesorios_perfil import ACCESORIOS_PERFIL
from apps.authentication.domain.banners_perfil import BANNERS_PERFIL
from apps.authentication.services import perfil
from apps.authentication.services.foto_perfil import TAMANIO_MAXIMO, FotoPerfilInvalida
from core.adapters.api_errors import ErrorDominioAPI
from core.adapters.throttling import MutantOperationThrottle

from .almacen_fotos_perfil import AlmacenFotosPerfil
from .permissions import HasRolePermission


class FotoPerfilInvalidaAPI(ErrorDominioAPI):
    default_code = "foto_no_valida"
    default_detail = "La fotografía no es válida."


class FotoNoEncontradaAPI(ErrorDominioAPI):
    status_code = status.HTTP_404_NOT_FOUND
    default_code = "foto_no_encontrada"
    default_detail = "No hay fotografía de perfil."


class AccesorioNoValidoAPI(ErrorDominioAPI):
    default_code = "accesorio_no_valido"
    default_detail = "El accesorio seleccionado no existe."


class BannerNoValidoAPI(ErrorDominioAPI):
    default_code = "banner_no_valido"
    default_detail = "El banner seleccionado no existe."


class FotoInfoSerializer(serializers.Serializer):
    version = serializers.IntegerField()
    url = serializers.CharField()


class PerfilSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    nombre_completo = serializers.CharField(allow_null=True)
    nombres = serializers.CharField(allow_null=True)
    apellidos = serializers.CharField(allow_null=True)
    email = serializers.EmailField(allow_null=True)
    cedula = serializers.CharField(allow_null=True)
    roles = serializers.ListField(child=serializers.CharField())
    accesorio = serializers.ChoiceField(choices=ACCESORIOS_PERFIL, allow_null=True)
    banner = serializers.ChoiceField(choices=BANNERS_PERFIL, allow_null=True)
    foto = FotoInfoSerializer(allow_null=True)


# Entradas de texto cuyo esquema publica solo los valores permitidos. La
# validación la hace el servicio, que responde con un `code` estable.
@extend_schema_field(
    serializers.ChoiceField(
        choices=ACCESORIOS_PERFIL, allow_null=True, allow_blank=True
    )
)
class CampoAccesorio(serializers.CharField):
    pass


@extend_schema_field(
    serializers.ChoiceField(choices=BANNERS_PERFIL, allow_null=True, allow_blank=True)
)
class CampoBanner(serializers.CharField):
    pass


class PersonalizacionSerializer(serializers.Serializer):
    accesorio = CampoAccesorio(
        allow_null=True, allow_blank=True, max_length=32, required=False
    )
    banner = CampoBanner(
        allow_null=True, allow_blank=True, max_length=32, required=False
    )

    def validate(self, attrs):
        if not attrs:
            raise serializers.ValidationError("Indique el accesorio o el banner.")
        return attrs


class FotoSubidaSerializer(serializers.Serializer):
    foto = serializers.FileField()


def _almacen() -> AlmacenFotosPerfil:
    return AlmacenFotosPerfil()


class _VistaPerfil(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated, HasRolePermission]
    throttle_classes = [MutantOperationThrottle]
    rbac_resource = "auth:perfil"


class PerfilView(_VistaPerfil):
    parser_classes = [JSONParser]

    @extend_schema(request=None, responses={200: PerfilSerializer})
    def get(self, request):
        return Response(perfil.datos_perfil(request.user))

    @extend_schema(request=PersonalizacionSerializer, responses={200: PerfilSerializer})
    def patch(self, request):
        entrada = PersonalizacionSerializer(data=request.data)
        entrada.is_valid(raise_exception=True)
        try:
            perfil.personalizar(request.user, entrada.validated_data)
        except perfil.AccesorioNoValido as exc:
            raise AccesorioNoValidoAPI() from exc
        except perfil.BannerNoValido as exc:
            raise BannerNoValidoAPI() from exc
        return Response(perfil.datos_perfil(request.user))


class FotoPerfilView(_VistaPerfil):
    parser_classes = [MultiPartParser]

    @extend_schema(request=None, responses={(200, "image/webp"): OpenApiTypes.BINARY})
    def get(self, request):
        ruta = request.user.foto_perfil
        almacen = _almacen()
        if not ruta or not almacen.existe(ruta):
            raise FotoNoEncontradaAPI()
        respuesta = FileResponse(almacen.abrir(ruta), content_type="image/webp")
        # La imagen nunca se interpreta como otro tipo ni ejecuta contenido.
        respuesta["X-Content-Type-Options"] = "nosniff"
        respuesta["Content-Security-Policy"] = "default-src 'none'; sandbox"
        respuesta["Content-Disposition"] = 'inline; filename="foto-perfil.webp"'
        # Privada (solo el navegador del usuario); la URL lleva la versión.
        respuesta["Cache-Control"] = "private, max-age=86400"
        return respuesta

    @extend_schema(
        request={"multipart/form-data": FotoSubidaSerializer},
        responses={200: PerfilSerializer},
    )
    def put(self, request):
        archivo = request.FILES.get("foto")
        if archivo is None:
            raise FotoPerfilInvalidaAPI("Seleccione una fotografía.", "foto_requerida")
        if archivo.size > TAMANIO_MAXIMO:
            # Sin leer el contenido completo.
            raise FotoPerfilInvalidaAPI(
                "La fotografía supera el tamaño máximo de 5 MB.",
                "foto_demasiado_grande",
            )
        try:
            perfil.reemplazar_foto(
                request.user, archivo.read(), archivo.content_type, _almacen()
            )
        except FotoPerfilInvalida as exc:
            raise FotoPerfilInvalidaAPI(exc.mensaje, exc.codigo) from exc
        return Response(perfil.datos_perfil(request.user))

    @extend_schema(request=None, responses={200: PerfilSerializer})
    def delete(self, request):
        perfil.quitar_foto(request.user, _almacen())
        return Response(perfil.datos_perfil(request.user))
