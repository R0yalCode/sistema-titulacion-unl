---
title: "Módulo: notificaciones"
---

# M-06 — notificaciones

| Campo | Valor |
|---|---|
| Objetivo | Notificaciones internas in-app (DEC-01) y bitácora inmutable de auditoría |
| Roles | Todos (cada usuario ve lo suyo) |

## Modelos

| Modelo | Campos clave | Restricciones |
|---|---|---|
| `NotificacionInterna` | `titulo`, `mensaje`, `leida`, `fecha_creacion` | FK usuario destino + expediente (+ petición opcional); 4 índices |
| `EventoAuditoria` | `accion` (10 valores TextChoices), `rol_usuario`, `ip`, `detalles` JSONB | FK PROTECT usuario/expediente; 4 índices temporales |

## Endpoints

| Método | Ruta | Caso de uso |
|---|---|---|
| GET | `/api/v1/notificaciones/` | Listado propio (`?leida=true|false`); sin paginación |
| PATCH | `/api/v1/notificaciones/{id}/marcar-leida/` | Marcar leída con doble verificación de propiedad |

## Reglas de negocio

1. El listado filtra siempre por `usuario_destino = request.user` (además del scope).
2. Despacho **sincrónico in-process** (sin cola ni correo): helpers por evento (observación, subsanación jurista/estudiante, informe, declaratoria).
3. Auditoría por signals `post_save` sobre la **creación** del expediente (`EXPEDIENTE_CREADO`), Checklist, Observación, Documento, Informe y Declaratoria; JSONB inmutable.
4. **Transiciones de estado (DT-12):** ya no se auditan por señales. Su única fuente es `expedientes/services/transiciones.py:registrar_transicion()`, que en la misma transacción guarda el estado, crea `HistorialEstado` y **un** `EventoAuditoria` `ESTADO_CAMBIADO` con el usuario autenticado que ejecuta la acción (antes se atribuía siempre al estudiante y se duplicaba con la señal del historial: H-24). Los eventos registrados antes del cambio no se modificaron.

## Limitaciones

- Los eventos `EXPEDIENTE_ENVIADO`, `SUBSANACION_REALIZADA` y `EXPEDIENTE_CANCELADO` están definidos, pero no se emiten: el envío y la subsanación quedan registrados como `ESTADO_CAMBIADO`.
- El listado no se pagina.
- El despacho es síncrono; no hay envío inmediato al navegador.
