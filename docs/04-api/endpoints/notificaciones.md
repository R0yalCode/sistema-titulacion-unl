---
title: "Endpoints: Notificaciones"
---

# Notificaciones

## GET /api/v1/notificaciones/

Listado de notificaciones del usuario autenticado (T038). **Sin paginación** (intencional); respuesta envuelta en `results`.

- **Parámetro de consulta**: `leida` (boolean opcional: `true`/`false`).
- **Roles**: todos los autenticados (siempre ámbito `own`: `usuario_destino = request.user`).
- **200**: `{ "results": [NotificacionInterna] }` con `id, expediente, expediente_numero, peticion, peticion_requisito_nombre, titulo, mensaje, leida, fecha_creacion`. Orden descendente por `fecha_creacion`.
- **401** si no hay token.

## PATCH /api/v1/notificaciones/{id}/marcar-leida/

Marca una notificación como leída.

- **Parámetro de ruta**: `id` UUID.
- **Cuerpo**: vacío (`NotificacionMarcarLeidaRequest` sin campos).
- **Roles**: únicamente el destinatario (doble verificación: scope + propiedad explícita).
- **Respuestas**:

| Código | Cuerpo |
|---|---|
| 200 | `NotificacionInterna` con `leida: true` |
| 404 | inexistente o de otro usuario |
| 401 | sin token |

## Tipos de aviso (2026-12-12)

Cada aviso incluye `tipo`, `categoria`, `pendiente` y `atendida_en`. Los de mensajes llevan `mensaje_interno` y no tienen `expediente`. La categoría decide cómo se presenta:

| Categoría | Tipos | Quién lo recibe | Se cierra cuando |
|---|---|---|---|
| `MENSAJE` | `MENSAJE_RECIBIDO` | Destinatario del mensaje | Lo lee |
| `DOCUMENTO` | `DOCUMENTO_PENDIENTE` | Estudiante, con documentos sin cargar | Están todos cargados |
| `DOCUMENTO` | `SOLICITUD_EMISION` | Secretaría de la carrera | Alguien carga el documento |
| `DOCUMENTO` | `DOCUMENTO_OBSERVADO` | Estudiante y Secretaría de la carrera | Se carga la corrección |
| `TAREA` | `ENVIAR_EXPEDIENTE` | Estudiante | Envía el expediente |
| `TAREA` | `INICIAR_VERIFICACION` | Abogado de la facultad | Se inicia la verificación |
| `TAREA` | `REVISAR_REQUISITOS` | Abogado y Analista de la facultad | No quedan requisitos por revisar, o uno se observa |
| `TAREA` | `EMITIR_INFORME` | Abogado de la facultad | Se emite el informe |
| `TAREA` | `DECLARAR_APTITUD` | Decano de la facultad | Se registra la declaratoria |
| `INFORMATIVA` | `INFORMATIVA` | Según el hecho | No requiere acción |

- Las tareas se calculan del estado real del expediente (`services/tareas.py`) en la misma transacción que lo cambia. Hay como máximo una abierta por persona, tipo y documento.
- `leida` solo indica si el usuario vio el aviso: leer una tarea no la da por hecha (`pendiente` sigue en `true`). Al atenderla queda leída y con `atendida_en`.
- Los avisos anteriores a la migración `notificaciones.0003` quedan como `INFORMATIVA`.
