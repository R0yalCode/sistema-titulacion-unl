---
title: "Seguridad — Autorización"
---

# Autorización

## Modelo: RBAC de mundo cerrado

Toda autorización pasa por `RBAC_MATRIX` (`apps/authentication/adapters/permissions.py`): recurso × método HTTP → conjunto de scopes por rol. **Una celda vacía deniega**; una vista que no declare recurso RBAC también deniega (`HasRolePermission`).

## Scopes

| Scope | Significado |
|---|---|
| `allow` | Paso libre (el queryset filtra después) |
| `own` | Solo objetos propios |
| `carrera` | Objetos de su carrera |
| `facultad` | Objetos de su facultad |
| `asignado` | Objetos donde el rol del usuario es la dependencia emisora |
| `borrador` | Solo operaciones en fase de borrador (Analista de Apoyo) |
| `deny` | Denegado explícito |

Orden restrictivo al acumular roles: `own > asignado > borrador > carrera > facultad > allow`.

## Aislamiento de datos (anti-IDOR)

`ScopeFilterMixin` (`core/adapters/scope_filter.py`) traduce el scope del rol a filtros ORM sobre `estudiante_id`/`carrera_id`/`facultad_id`. Los detalles y acciones usan `get_object_or_404(self.get_queryset())`: **un objeto ajeno responde 404**, no 403 (no se filtra su existencia). Casos especiales con autorización manual equivalente: descarga de documentos (con soporte `asignado`) y marcar-leída (doble verificación de propiedad).

## Excepciones declaradas

- `ANALISTA_APOYO` tiene scope `borrador` en checklist/informes: evalúa y emite solo en fase de borrador.
- Un rol sin celdas en la matriz tiene todo denegado.

## Verificación

Las pruebas comparan la matriz con la especificación, comprueban el aislamiento de cada rol y recorren el trámite completo (`test_rbac_permissions.py`, `test_idor_isolation_expediente.py` y `backend/tests/e2e/`).
