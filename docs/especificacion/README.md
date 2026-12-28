# Especificación

Documentos con los que se definió el sistema. El código, las pruebas y las decisiones citan sus identificadores (`RF-`, `RNF-`, `RN-`, `DEC-`, `P-`, `BE-`…).

| Documento | Contenido |
|---|---|
| [Constitución](001-tramite-titulacion/constitucion.md) | Principios obligatorios de arquitectura, seguridad, calidad y alcance |
| [Trámite: especificación](001-tramite-titulacion/specify.md) | Requisitos funcionales y no funcionales, flujos y matriz de permisos |
| [Trámite: clarificaciones](001-tramite-titulacion/clarify.md) | Ambigüedades resueltas y decisiones `DEC-01` a `DEC-05` |
| [Trámite: plan técnico](001-tramite-titulacion/plan.md) | Arquitectura, modelo de datos y contratos previstos |
| [Frontend: especificación](003-frontend-titulacion/specify.md) | Vistas `V-01` a `V-09`, rutas y criterios de aceptación |
| [Frontend: clarificaciones](003-frontend-titulacion/clarify.md) | Decisiones `DEC-01` a `DEC-19` y dependencias `BE-01` a `BE-11` |
| [Frontend: plan técnico](003-frontend-titulacion/plan.md) | Estructura, autenticación y manejo de errores previstos |

## Cómo leerlos

- **Son documentos de diseño con fecha.** Describen lo que se decidió, no el estado actual. Para saber qué hace el sistema hoy, consulte la [arquitectura](../02-arquitectura/arquitectura-general.md), los [módulos](../03-modulos/inventario-modulos.md) y el contrato `backend/openapi.yaml`.
- **Los identificadores `DEC-` se repiten** entre las dos especificaciones: indique siempre a cuál se refiere.
- Algunos pasajes citan listas de tareas, prototipos y auditorías internas que ya no forman parte del repositorio. Permanecen en el historial de Git.
