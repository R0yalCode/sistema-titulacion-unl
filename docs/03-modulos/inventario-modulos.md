---
title: "Inventario de módulos"
---

# Inventario de módulos

El backend es un monolito modular: cada carpeta de `backend/src/apps/` es un módulo con su dominio, sus servicios y sus adaptadores.

| Módulo | Responsabilidad |
|---|---|
| [authentication](modulo-authentication.md) | Identidad, segundo factor, JWT, roles, permisos y perfil |
| [academico](../academico/perfil-academico-mock-sga.md) | Catálogo de facultades y carreras, y perfil académico (MockSGA) |
| [expedientes](modulo-expedientes.md) | Ciclo de vida del expediente, bandeja y plazos |
| [peticiones](modulo-peticiones.md) | Requisitos del Art. 235 y documentos PDF versionados |
| [verificacion](modulo-verificacion.md) | Checklist, observaciones y subsanación |
| [resoluciones](modulo-resoluciones.md) | Informe de aptitud y declaratoria |
| [notificaciones](modulo-notificaciones.md) | Avisos internos, tareas y auditoría |
| [mensajeria](modulo-mensajeria.md) | Mensajes privados entre usuarios |
| [entorno_pruebas](../testing/DATASET_PRUEBAS_INSTITUCIONAL.md) | Dataset de demostración, solo en desarrollo |
| [core](modulo-core.md) | Infraestructura compartida (no es una app de Django) |

La fase actual cubre solo la Declaratoria de Aptitud Legal. Propuestas, tutorías, sustentaciones, calificaciones y registro de titulados no están implementados.
