---
title: "Módulo: core"
---

# M-07 — core (infraestructura compartida)

| Campo | Valor |
|---|---|
| Objetivo | Infraestructura transversal: aislamiento por ámbito, validación de PDF, almacenamiento privado y adaptador del SGA |
| Naturaleza | No es una app Django; es un paquete de puertos y adaptadores |

## Componentes

| Componente | Responsabilidad | Detalles |
|---|---|---|
| `adapters/scope_filter.py` | Anti-IDOR a nivel ORM | `ScopeFilterMixin.scope_queryset`: rol→ámbito (`own/carrera/facultad/all`; un rol desconocido→denegado); compone `Q()` sobre `estudiante_id/carrera_id/facultad_id`; anónimo o sin predicates → `queryset.none()` |
| `adapters/pdf_validation.py` | Validación de PDFs | ≤10 MB (`file_too_large`), magic bytes `%PDF-` reales (`invalid_magic_bytes`), hash SHA-256 en streaming; devuelve `{tamanio_bytes, hash_sha256, tipo_mime}` |
| `adapters/local_storage.py` | Almacenamiento privado | `PrivateMediaStorage` sobre `MEDIA_ROOT/private` (o `PRIVATE_MEDIA_ROOT`); `url()` prohibido (NotImplementedError); rutas `expedientes/{año}/{id}/{timestamp}_{nombre}`; guardar/obtener/eliminar |
| `adapters/mock_sga.py` + `ports/` | Puerto del SGA | `ISGALegacyPort`; dataclasses frozen (promedio inmutable, RN-005); `MockSGAAdapter` con fixture JSON de 5 récords, búsqueda por cédula, caché perezosa, sin conexiones reales |

## Reglas de uso

- Las apps de negocio consumen `core` pero `core` nunca importa de las apps (dependencia unidireccional).
- Toda vista que exponga objetos por dueño/carrera/facultad debe usar `ScopeFilterMixin` + `get_object_or_404(self.get_queryset())`.

## Otros componentes

| Componente | Responsabilidad |
|---|---|
| `adapters/throttling.py` | Límites de frecuencia por IP real y por usuario |
| `adapters/health.py` | `GET /health/` |
| `adapters/entorno_demo.py` | Impide cargar datos de demostración fuera de desarrollo |
| `adapters/middleware.py` | Petición actual, para auditoría y registros |
