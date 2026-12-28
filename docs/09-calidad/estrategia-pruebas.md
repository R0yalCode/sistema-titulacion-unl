---
title: "Estrategia de pruebas"
---

# Estrategia de pruebas

## Qué se prueba

| Nivel | Dónde | Qué comprueba |
|---|---|---|
| Dominio y servicios | `backend/src/apps/*/tests` | Reglas del trámite, estados, plazos y transacciones |
| API y permisos | `backend/src/apps/*/tests` | Respuestas HTTP, matriz de permisos y aislamiento entre usuarios |
| Infraestructura | `backend/src/core` | Validación de PDF, archivos, límites, registros y configuración de producción |
| Trámite completo | `backend/tests/e2e` | Recorrido desde la solicitud hasta la declaratoria |
| PostgreSQL | `backend/tests/integration` | Bloqueos y concurrencia, que SQLite no reproduce |
| Interfaz | `frontend/src/**/*.test.tsx` | Componentes, rutas, permisos, errores y accesibilidad con axe |

## Criterios

- La matriz de permisos del código se compara con la de la especificación.
- Un objeto ajeno debe responder 404, no 403.
- Las pruebas del frontend simulan la API con MSW; no usan un servidor real.

## En CI

`.github/workflows/ci.yml` ejecuta cuatro jobs: frontend, backend con SQLite, backend con PostgreSQL 16 y comparación del contrato OpenAPI. El [análisis de seguridad](ci-seguridad.md) va aparte.

## Lo que no está cubierto

- Recorridos automatizados en un navegador real.
- Pruebas de carga.
- El flujo completo con la configuración de producción.
