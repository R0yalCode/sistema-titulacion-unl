---
title: "Endpoints: Expedientes"
---

# Expedientes

## POST /api/v1/expedientes/

Crea la solicitud en `BORRADOR` con sus 5 peticiones del Art. 235, en una sola transacción.

- **Cuerpo**: `{}`. El servidor obtiene la carrera y la facultad del [perfil académico](../../academico/perfil-academico-mock-sga.md); enviarlas devuelve 400 `campo_no_permitido`.
- **Roles**: ESTUDIANTE.
- **Respuestas**:

| Código | Significado |
|---|---|
| 201 | Expediente en borrador, con su `numero_expediente` |
| 400 | `expediente_activo_existente` o `campo_no_permitido` |
| 422 | Perfil académico no asociado, incompleto, inconsistente o carrera inactiva |
| 503 | Fuente académica no configurada o no disponible |
| 401 / 403 | Sin token / rol sin permiso |

## GET /api/v1/expedientes/mi-tramite/

Resumen del trámite del estudiante autenticado. Devuelve `expediente: null` si aún no tiene solicitud. Solo ESTUDIANTE.

## GET /api/v1/expedientes/bandeja/

Bandeja operativa paginada, filtrada por los estados de intervención del rol (HU-005).

- **Parámetros de consulta**: `page` (entero, opcional), `page_size` (entero, opcional, máx 50; por defecto 10).
- **Roles**: según `MAPA_INTERVENCION_POR_ROL`; DIRECTOR → vacía por diseño. SECRETARIA_CARRERA → todos los de su carrera salvo los cancelados, con los que esperan su respuesta primero.
- **200**: `PaginatedBandejaExpedienteList` `{count, next, previous, results: [BandejaExpediente]}` con `id, numero_expediente, numero_providencia, estado, estudiante_id, estudiante_nombre, carrera_nombre, documentos_cargados, documentos_total, por_atender` y fechas. `por_atender`: solicitudes sin documento y correcciones que la Secretaría puede atender. Orden: `fecha_limite_atencion, fecha_creacion`.
- **401 / 403**.

## GET /api/v1/expedientes/{id}/

Detalle completo del expediente (aislamiento por ámbito).

- **Parámetro de ruta**: `id` (UUID, obligatorio).
- **200**: `ExpedienteDetalle`: datos del expediente, `estudiante` (nombre, cédula y correo), `carrera_nombre`, `facultad_nombre`, `resoluciones` que el rol puede leer y `peticiones`.
- Cada petición incluye `documento` (versión vigente, nombre, fecha y quién lo cargó) y `observacion` (motivo, fecha y `checklist_id` para corregirla). No incluye quién observó.
- **404**: inexistente **o** fuera del ámbito del rol (anti-IDOR). **401/403**.

## POST /api/v1/expedientes/{id}/enviar/

Envío formal: BORRADOR→ENVIADA, genera providencia `PROV-AAAA-NNNN`, fija `fecha_recepcion` (UTC) y `fecha_limite_atencion` (+8 días hábiles).

- **Cuerpo**: vacío (`ExpedienteEnviadoRequest` sin campos). Sin parámetros de consulta.
- **Roles**: estudiante propietario (forzado server-side).
- **Respuestas**:

| Código | Cuerpo (`ExpedienteEnviado`) |
|---|---|
| 200 | expediente con `estado="ENVIADA"`, `numero_providencia`, `fecha_recepcion`, `fecha_limite_atencion` |
| 400 | estado inválido (p. ej. reenvío) |
| 422 | `{ "code": "requisitos_incompletos" }` — requisitos sin documento en firme |
| 404 | ajeno/inexistente; 401/403 |

## POST /api/v1/expedientes/{id}/iniciar-verificacion/

ENVIADA→EN_VERIFICACION. Cuerpo vacío. Solo SECRETARIO_ABOGADO, en su facultad. **400** si el estado no lo permite; **404** ajeno; 401/403.

## POST /api/v1/expedientes/{id}/observar/

Registra una observación accionable sobre una petición (T028): pausa el plazo, petición→OBSERVADO, expediente→OBSERVADA, notifica al estudiante.

- **Cuerpo** (`ObservacionRegistroRequest`): `{ "motivo_observacion": string (obligatorio) }` sobre la petición indicada en la ruta de la acción.
- **Roles**: SECRETARIO_ABOGADO.
- **200** con `ObservacionResponse`; **400** (estado inválido / sin motivo); **404** ajeno; 401/403.

## GET /api/v1/expedientes/{expediente_id}/checklist/

Listado del checklist del expediente.

- **Roles**: SECRETARIO_ABOGADO, ANALISTA_APOYO, ADMINISTRADOR.
- **200**: `[ChecklistVerification]` con `id, requisito_codigo, requisito_nombre, estado_verificacion, evaluado_por, evaluado_por_username, fecha_evaluacion`.
- **404** si el expediente es ajeno; 401/403.
