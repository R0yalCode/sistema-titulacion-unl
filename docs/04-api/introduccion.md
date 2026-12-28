---
title: "API — Introducción"
---

# API REST de SGT-SIAAF

## Contrato canónico

- **Fuente de verdad**: `backend/openapi.yaml` (generado con drf-spectacular desde el código; contrato único del repositorio).
- **Servido en vivo**: `GET /api/v1/schema/` (OpenAPI), `GET /api/v1/docs/` (Swagger UI), `GET /api/v1/redoc/` (Redoc).
- **43 operaciones** en 37 rutas, incluidas las de documentación. CI comprueba que el archivo versionado coincide con el código.

## Base URL y versionado

```
http://localhost:8000/api/v1/
```

Versionado por prefijo de ruta (`/api/v1/`). No hay negociación de versión por cabecera.

## Referencia por grupos

| Grupo | Página |
|---|---|
| Autenticación y perfil | [auth.md](endpoints/auth.md) |
| Perfil académico | [Perfil académico y MockSGA](../academico/perfil-academico-mock-sga.md) |
| Expedientes | [expedientes.md](endpoints/expedientes.md) |
| Peticiones y documentos | [peticiones.md](endpoints/peticiones.md) |
| Checklist | [checklist.md](endpoints/checklist.md) |
| Resoluciones | [resoluciones.md](endpoints/resoluciones.md) |
| Notificaciones | [notificaciones.md](endpoints/notificaciones.md) |
| Mensajería | [Módulo de mensajería](../03-modulos/modulo-mensajeria.md) |

## Principios del contrato

1. Solo JSON (excepto carga de PDF: `multipart/form-data` y descargas: `application/pdf`).
2. Errores con cuerpo DRF estándar (`detail` y/o `fieldErrors`) y `code` semántico cuando aplica.
3. IDs UUID v4 en rutas; sin IDs secuenciales expuestos.
4. Los datos del trámite no se borran. La única operación DELETE retira la fotografía de perfil.
