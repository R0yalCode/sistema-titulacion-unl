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
| `Role` | `name` unique con choices de 7 roles (`RESPONSABLE_DEPENDENCIA` se retirado del MVP el 2026-12-07 (DK-015)), `description` | — |
| `UserRole` | `fecha_asignacion` | FK user+role; UniqueConstraint `(user, role)` |

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/v1/auth/login/` | Paso 1: correo y contraseña. Devuelve un reto MFA, o el JWT si hay confianza vigente |
| POST | `/api/v1/auth/mfa/setup/`, `/mfa/setup/confirm/` | Registro del autenticador TOTP |
| POST | `/api/v1/auth/mfa/verify/`, `/mfa/recovery/` | Segundo factor o código de recuperación |
| POST | `/api/v1/auth/mfa/reset/`, `/mfa/reset/confirm/` | Restablecimiento del 2FA por enlace |
| POST | `/api/v1/auth/password-reset/`, `/validate/`, `/confirm/` | Recuperación de contraseña |
| POST | `/api/v1/auth/logout/` | Revoca la confianza del dispositivo |

`POST /api/v1/auth/token/` se retiró (AUTH-B). El JWT incluye los claims `cedula` y `roles`.

## Reglas de negocio y permisos

- Matriz `RBAC_MATRIX` (permissions.py:24-115): recurso × método → roles con scopes (`allow`, `own`, `carrera`, `facultad`, `asignado`, `borrador`, `deny`). Celda vacía = denegado.
- `HasRolePermission`: deniega si la vista no declara recurso RBAC.
- Orden restrictivo de scopes: `own > asignado > borrador > carrera > facultad > allow`.

## Dependencias

Ninguna externa (es la base). `core.scope_filter` consume los roles para filtrar querysets.

## Pruebas (28)

`test_jwt.py` (7): login válido/inválido, expiración, sin token, firma inválida. `test_rbac_permissions.py` (17): matriz == literal 6.2 de la spec, celdas por rol, mundo cerrado, anon 401, IDOR. `test_django_admin.py` (4): smoke del Admin (ADR-0009).

## Administración

`seed_initial_data` (management command idempotente): 7 cuentas demo cuya contraseña se toma de la variable de entorno obligatoria `SEED_DEMO_PASSWORD` (sin valor por defecto ni literal en el código), con advertencia explícita de no producción.

## Estado y limitaciones

- **Implementado y verificado.**
- JWT sin rotación ni blacklist (AUD-P2-04); sin throttling en el login (AUD-P0-02).
- Celdas de la matriz sin endpoint asociado (`catalogos:requisitos`) — preparación futura.
