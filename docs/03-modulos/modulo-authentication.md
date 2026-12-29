---
title: "Módulo: authentication"
---

# M-01 — authentication

| Campo | Valor |
|---|---|
| Objetivo | Identidad institucional, roles, emisión de JWT y matriz de autorización |
| Responsabilidad | Usuario (UUID, cédula, carrera/facultad), catálogo de roles, asignaciones, claims del token, RBAC de mundo cerrado |
| Procesos | Login; autorización de todas las operaciones de la API |
| Roles | Todos (define la matriz) |

## Modelos (`adapters/models.py`)

| Modelo | Campos clave | Relaciones/Restricciones |
|---|---|---|
| `User` (AbstractUser) | `id` UUID, `cedula` único (validador de dígitos), `carrera_id`, `facultad_id` (UUID indexados) | `has_role()`, `get_roles()` |
| `Role` | `name` único, con 7 roles, `description` | — |
| `UserRole` | `fecha_asignacion` | FK user+role; UniqueConstraint `(user, role)` |
| `MfaDevice`, `MfaRecoveryCode` | Secreto TOTP cifrado; códigos de recuperación como hash | Por usuario |
| `MfaChallenge`, `TrustedDevice` | Retos de ingreso y dispositivos de confianza, como hash | Con caducidad |
| `EventoAutenticacion` | Auditoría de ingreso y 2FA, sin secretos | Solo lectura |
| `IdentidadEntornoBD` | `desarrollo` o `produccion` | Una sola fila, protegida con triggers |

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/v1/auth/login/` | Paso 1: correo y contraseña. Devuelve un reto MFA, o el JWT si hay confianza vigente |
| POST | `/api/v1/auth/mfa/setup/`, `/mfa/setup/confirm/` | Registro del autenticador TOTP |
| POST | `/api/v1/auth/mfa/verify/`, `/mfa/recovery/` | Segundo factor o código de recuperación |
| POST | `/api/v1/auth/mfa/reset/`, `/mfa/reset/confirm/` | Restablecimiento del 2FA por enlace |
| POST | `/api/v1/auth/password-reset/`, `/validate/`, `/confirm/` | Recuperación de contraseña |
| POST | `/api/v1/auth/logout/` | Revoca la confianza del dispositivo |
| GET, PATCH | `/api/v1/auth/perfil/` | Perfil propio: accesorio del avatar. También acepta `banner`, que la interfaz ya no usa: el banner es siempre la fotografía del campus |
| GET, PUT, DELETE | `/api/v1/auth/perfil/foto/` | Fotografía propia |

`POST /api/v1/auth/token/` se retiró (AUTH-B). El JWT incluye los claims `cedula` y `roles`.

## Reglas de negocio y permisos

- Matriz `RBAC_MATRIX` (permissions.py): recurso × método → roles con scopes (`allow`, `own`, `carrera`, `facultad`, `asignado`, `borrador`, `deny`). Celda vacía = denegado.
- `HasRolePermission`: deniega si la vista no declara recurso RBAC.
- Orden restrictivo de scopes: `own > asignado > borrador > carrera > facultad > allow`.

## Dependencias

Ninguna externa (es la base). `core.scope_filter` consume los roles para filtrar querysets.

## Administración

`seed_initial_data` (management command idempotente): 7 cuentas demo cuya contraseña se toma de la variable de entorno obligatoria `SEED_DEMO_PASSWORD` (sin valor por defecto ni literal en el código), con advertencia explícita de no producción.

## Estado y limitaciones

- Un JWT emitido no se puede revocar antes de caducar (30 minutos).
- La consola `/admin/` no aplica el segundo factor.
- Celdas de la matriz sin endpoint asociado (`catalogos:requisitos`) — preparación futura.
