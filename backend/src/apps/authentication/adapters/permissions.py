"""Adaptador de permisos RBAC server-side (RNF-002, C-004).

Evalua la combinacion (Rol x Recurso x Accion HTTP) contra la matriz
aprobada en specify.md seccion 6.2. El default es denegar (mundo cerrado).

Los valores de alcance distintos de DENY y ALLOW son contratos para el
filtrado ORM por ambito (core/adapters/scope_filter.py, T010):
o el permiso deja pasar y el queryset es quien aísla los registros.
"""

from rest_framework import permissions

from apps.authentication.adapters.models import User

ALLOW = "allow"
SCOPE_OWN = "own"
SCOPE_CARRERA = "carrera"
SCOPE_FACULTAD = "facultad"
SCOPE_ASIGNADO = "asignado"
SCOPE_BORRADOR = "borrador"
DENY = "deny"


RBAC_MATRIX = {
    "notificaciones": {
        "GET": {
            "ESTUDIANTE": SCOPE_OWN,
            "SECRETARIA_CARRERA": SCOPE_CARRERA,
            "SECRETARIO_ABOGADO": SCOPE_FACULTAD,
            "ANALISTA_APOYO": SCOPE_FACULTAD,
            "DECANO": SCOPE_FACULTAD,
            "DIRECTOR_CARRERA": SCOPE_CARRERA,
            "ADMINISTRADOR": ALLOW,
        },
        "PATCH": {
            "ESTUDIANTE": SCOPE_OWN,
            "SECRETARIA_CARRERA": SCOPE_CARRERA,
            "SECRETARIO_ABOGADO": SCOPE_FACULTAD,
            "ANALISTA_APOYO": SCOPE_FACULTAD,
            "DECANO": SCOPE_FACULTAD,
            "DIRECTOR_CARRERA": SCOPE_CARRERA,
            "ADMINISTRADOR": ALLOW,
        },
    },
    "expedientes": {
        "POST": {"ESTUDIANTE": ALLOW, "ADMINISTRADOR": ALLOW},
        "GET": {
            "ESTUDIANTE": SCOPE_OWN,
            "SECRETARIA_CARRERA": SCOPE_CARRERA,
            "SECRETARIO_ABOGADO": SCOPE_FACULTAD,
            "ANALISTA_APOYO": SCOPE_FACULTAD,
            "DECANO": SCOPE_FACULTAD,
            "DIRECTOR_CARRERA": SCOPE_CARRERA,
            "ADMINISTRADOR": ALLOW,
        },
    },
    # Perfil personalizable (P4, 2026-12-09): fotografía y accesorio del
    # propio usuario. Las vistas no aceptan identificadores (alcance own).
    "auth:perfil": {
        metodo: {
            "ESTUDIANTE": SCOPE_OWN,
            "SECRETARIA_CARRERA": SCOPE_OWN,
            "SECRETARIO_ABOGADO": SCOPE_OWN,
            "ANALISTA_APOYO": SCOPE_OWN,
            "DECANO": SCOPE_OWN,
            "DIRECTOR_CARRERA": SCOPE_OWN,
            "ADMINISTRADOR": SCOPE_OWN,
        }
        for metodo in ("GET", "PATCH", "PUT", "DELETE")
    },
    # Mensajería interna (decisión del responsable, 2026-12-12): todos los roles
    # escriben a cualquier usuario activo, pero solo alcanzan sus mensajes. El
    # ámbito es `own` también para el Administrador.
    "mensajes": {
        metodo: {
            "ESTUDIANTE": SCOPE_OWN,
            "SECRETARIA_CARRERA": SCOPE_OWN,
            "SECRETARIO_ABOGADO": SCOPE_OWN,
            "ANALISTA_APOYO": SCOPE_OWN,
            "DECANO": SCOPE_OWN,
            "DIRECTOR_CARRERA": SCOPE_OWN,
            "ADMINISTRADOR": SCOPE_OWN,
        }
        for metodo in ("GET", "POST", "PATCH")
    },
    "expedientes:enviar": {"POST": {"ESTUDIANTE": SCOPE_OWN}},
    # Dashboard del estudiante (2026-11-19): resumen de solo lectura de su
    # propio trámite; la vista no acepta identificadores (alcance own).
    "expedientes:mi_tramite": {"GET": {"ESTUDIANTE": SCOPE_OWN}},
    # Perfil académico (V-03, MockSGA 2026-11-22): solo el propio perfil del
    # estudiante; la vista no acepta identificadores (alcance own).
    "perfil_academico": {"GET": {"ESTUDIANTE": SCOPE_OWN}},
    # AUT-02 (2026-11-11): celda nueva, exclusiva de PLB-E2-01. El ANALISTA_APOYO
    # queda excluido hasta DP-01b.
    "expedientes:iniciar_verificacion": {
        "POST": {"SECRETARIO_ABOGADO": SCOPE_FACULTAD}
    },
    "peticiones": {"POST": {"ESTUDIANTE": SCOPE_OWN, "ADMINISTRADOR": ALLOW}},
    "peticiones:documento": {
        "POST": {
            "ESTUDIANTE": SCOPE_OWN,
            "SECRETARIA_CARRERA": SCOPE_ASIGNADO,
            "SECRETARIO_ABOGADO": SCOPE_ASIGNADO,
            "ANALISTA_APOYO": SCOPE_ASIGNADO,
            "DIRECTOR_CARRERA": SCOPE_ASIGNADO,
            "ADMINISTRADOR": ALLOW,
        },
        # Lectura (autorizada por el responsable el 2026-12-12; H-07): quien
        # revisa o decide lee los documentos de los expedientes de su ámbito.
        "GET": {
            "ESTUDIANTE": SCOPE_OWN,
            "SECRETARIA_CARRERA": SCOPE_CARRERA,
            "SECRETARIO_ABOGADO": SCOPE_FACULTAD,
            "ANALISTA_APOYO": SCOPE_FACULTAD,
            "DECANO": SCOPE_FACULTAD,
            "DIRECTOR_CARRERA": SCOPE_ASIGNADO,
            "ADMINISTRADOR": ALLOW,
        },
    },
    # Lectura de las resoluciones emitidas. La Providencia 590 la leen quienes
    # la elaboran y quien decide sobre ella; el Memorando 162, además, sus
    # destinatarios (DEC-04: estudiante y autoridades en copia) y la Secretaría.
    "resoluciones:informe": {
        "GET": {
            "SECRETARIO_ABOGADO": SCOPE_FACULTAD,
            "ANALISTA_APOYO": SCOPE_FACULTAD,
            "DECANO": SCOPE_FACULTAD,
            "ADMINISTRADOR": ALLOW,
        }
    },
    "resoluciones:memorando": {
        "GET": {
            "ESTUDIANTE": SCOPE_OWN,
            "SECRETARIA_CARRERA": SCOPE_CARRERA,
            "SECRETARIO_ABOGADO": SCOPE_FACULTAD,
            "ANALISTA_APOYO": SCOPE_FACULTAD,
            "DECANO": SCOPE_FACULTAD,
            "DIRECTOR_CARRERA": SCOPE_CARRERA,
            "ADMINISTRADOR": ALLOW,
        }
    },
    "checklist": {
        "GET": {
            "SECRETARIO_ABOGADO": SCOPE_FACULTAD,
            "ANALISTA_APOYO": SCOPE_FACULTAD,
            "ADMINISTRADOR": ALLOW,
        },
        "PUT": {
            "SECRETARIO_ABOGADO": ALLOW,
            "ANALISTA_APOYO": SCOPE_BORRADOR,
            "ADMINISTRADOR": ALLOW,
        },
        "PATCH": {
            "SECRETARIO_ABOGADO": ALLOW,
            "ANALISTA_APOYO": SCOPE_BORRADOR,
            "ADMINISTRADOR": ALLOW,
        },
        "POST": {
            "ESTUDIANTE": SCOPE_OWN,
            "SECRETARIA_CARRERA": SCOPE_CARRERA,
            "ADMINISTRADOR": ALLOW,
        },
    },
    "expedientes:observar": {"POST": {"SECRETARIO_ABOGADO": ALLOW}},
    "informes": {
        "POST": {
            "SECRETARIO_ABOGADO": ALLOW,
            "ANALISTA_APOYO": SCOPE_BORRADOR,
        }
    },
    "declaratorias": {
        "POST": {"DECANO": ALLOW},
        "PUT": {"DECANO": ALLOW},
        "PATCH": {"DECANO": ALLOW},
    },
    "catalogos:requisitos": {
        "POST": {"ADMINISTRADOR": ALLOW},
        "PUT": {"ADMINISTRADOR": ALLOW},
    },
}


def get_granted_scopes(user: "User | None", resource: str, method: str) -> set[str]:
    """Scopes concedidos a los roles del usuario sobre (recurso, metodo).

    Devuelve el conjunto con union de concesiones por rol. Conjunto vacio
    significa denegado.
    """
    methods = RBAC_MATRIX.get(resource, {})
    roles_map = methods.get(method.upper(), {})
    if user is None or not user.is_authenticated:
        return set()
    scopes = {roles_map[rol] for rol in user.get_roles() if rol in roles_map}
    return {s for s in scopes if s != DENY}


def get_scope(user: "User | None", resource: str, method: str) -> str:
    """Scope mas restrictivo concedido (para vistas con un solo alcance)."""
    scopes = get_granted_scopes(user, resource, method)
    if not scopes:
        return DENY
    restrictive_order = (
        SCOPE_OWN,
        SCOPE_ASIGNADO,
        SCOPE_BORRADOR,
        SCOPE_CARRERA,
        SCOPE_FACULTAD,
        ALLOW,
    )
    for scope in restrictive_order:
        if scope in scopes:
            return scope
    return DENY


class HasRolePermission(permissions.BasePermission):
    """Permiso DRF que evalua la matriz RBAC 6.2 (denegacion por defecto)."""

    message = (
        "El rol del usuario no esta autorizado para esta operacion sobre " "el recurso."
    )

    def has_permission(self, request, view) -> bool:
        getter = getattr(view, "get_rbac_resource", None)
        resource = (
            getter() if getter is not None else getattr(view, "rbac_resource", None)
        )
        if resource is None:
            return False
        return bool(get_granted_scopes(request.user, resource, request.method))
