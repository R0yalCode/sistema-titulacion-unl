# Plan de microanimaciones de carga y eliminación de archivos (DK-010 centralizada)

**Rama:** `feat/microanimaciones-archivos` (desde `develop` en `fc399bf`; worktree `../sgt-siaaf-microanimaciones`)\
**Modalidad:** implementación centralizada (DK-010), con la autorización general de RG-001\
**Reparto aprobado por el responsable (R0yalCode):** 2026-12-08\
**Bitácora:** `SIAAF-KNOWLEDGE/09-SESSION-LOGS/2026/2026-12-08-microanimaciones-archivos.md`

## 1. Alcance

- **T1 Carga:** icono del tipo de archivo que se llena con el porcentaje **real** de subida, porcentaje visible, estados pendiente/cargando/completado/error, confirmación breve, reintento y ningún «completado» antes de la respuesta del servidor.
- **T2 Eliminación con trituradora:** animación de trituradora y control «Quitar archivo».
- **T3 Diseño:** mismo lenguaje visual (tokens de `tokens.css`, colores de estado, marca y dorado), responsive y `prefers-reduced-motion`, accesible.
- **T4 Verificación:** pruebas automatizadas y comprobaciones descritas en §6.

Sin dependencias nuevas: SVG, CSS y React, más `XMLHttpRequest` nativo para el progreso.

## 2. Hallazgos previos

1. Un único componente de subida (`components/ui/FileUpload.tsx`) con tres consumidores: V-05 carga de documento (`CargarDocumentoDialog`), V-04 subsanación del checklist (`ChecklistSection`) y V-08 declaratoria (`ResolucionesSection`).
2. El cliente usaba `fetch`, que no expone el progreso de subida: no había porcentaje real.
3. El backend **no tiene ningún endpoint DELETE** (`backend/openapi.yaml` sin `delete:`; vistas de archivos de solo lectura). Los documentos se versionan (N+1, `es_vigente`), la arquitectura exige conservar «el historial completo de entregas» y el admin tiene la eliminación deshabilitada (ADR-0009).

## 3. Decisiones del responsable (2026-12-08)

- Reparto M1–M5 aprobado (§4).
- **T2:** se autoriza diseñar una eliminación real en el backend como excepción, **con una aprobación adicional del diseño antes de tocar código del backend** (§7). Mientras tanto, la trituradora retira un archivo elegido y todavía no enviado: eliminación real de esa selección, sin simular nada en el servidor.
- Se mantiene: sin migraciones ni O1–O8 sin autorización, sin tocar datos persistentes, `main` intacta y sin merge en `develop` sin autorización.

## 4. Reparto (RG-001 §11)

| Tarea | Responsable (autor Git) | Archivos principales | Commits |
|---|---|---|---:|
| M1 Subida con progreso real (`XMLHttpRequest`) | JJOC3S | `api/client.ts`, `api/endpoints/{peticiones,checklist,resoluciones}.ts`, `vitest.config.ts` | 1 |
| M2 Animación de carga (`FileTypeIcon`, `FileUploadProgress`) | 7777-C | `components/ui/FileTypeIcon.*`, `components/ui/FileUploadProgress.*` | 1 |
| M3 Trituradora y «Quitar archivo» (`FileShredder`, `FileUpload`) | 7777-C | `components/ui/FileShredder.*`, `components/ui/FileUpload.*` | 1 |
| M4 Integración en los tres formularios | JJOC3S | `lib/subidas.ts`, `features/{peticiones,expediente,bandeja}/…` | 1 |
| M5 Plan, bitácora y estado | R0yalCode | este plan, la bitácora y `00-CORE/CURRENT_STATE.md` | 1 |

Orden: M1 ∥ M2 ∥ M3 → M4 → M5. Committer de todos los commits: R0yalCode. El autor Git identifica al integrante responsable; la ejecución material corresponde a la herramienta de asistencia, que no figura como autor, committer ni coautor.

**Equilibrio de commits** desde RG-001 (sin merges, por autor): antes 3/3/3/2/2 (R0yalCode, Dan1el17, JuanCalopinoo, 7777-C, JJOC3S); tras el ciclo 4/3/3/4/4, diferencia máxima 1. Dan1el17 y JuanCalopinoo no reciben tarea por falta de trabajo genuino; se priorizan en la fase de backend de §7.

## 5. Diseño de las animaciones

- **Carga (M2):** hoja con esquina doblada y etiqueta del tipo (PDF) que se llena de abajo arriba (`translateY` según el porcentaje real, 320 ms). Si el navegador no conoce el total, oleaje indeterminado sin porcentaje. Al 100 % enviado sin respuesta: «Procesando en el servidor…» con un pulso suave. Solo con el 2xx: tarjeta en tono de éxito e insignia con un trazo de confirmación (360 ms). Error: tono de peligro, mensaje real y «Reintentar».
- **Trituradora (M3):** la hoja baja hacia la ranura de una trituradora (color de marca, ranura y LED dorados) y sale en siete tiras que caen, giran y se desvanecen (~1,1 s). El archivo se retira solo al terminar; un respaldo de tiempo garantiza el final si el navegador no emite `animationend`.
- **Accesibilidad:** `role="group"` con el nombre del archivo; `progressbar` con `aria-valuenow`/`aria-valuetext` reales; `aria-live` solo para cambios de estado; error con `role="alert"`; trituradora anunciada como «Quitando <archivo>…» y gráfico `aria-hidden`; el foco vuelve a «Seleccionar archivo» tras quitar.
- **Movimiento reducido:** sin oleaje, pulso ni trazos; la trituradora termina de inmediato.
- **Responsive:** en pantallas de 480 px o menos las acciones pasan a su propia fila.

## 6. Verificación

| Comprobación | Resultado |
|---|---|
| Lint, typecheck y build | Sin errores |
| Suite completa | 762/762 en tres ejecuciones consecutivas |
| Progreso real, porcentaje desconocido, 401, 400, red, tiempo agotado, señal abortada | `uploadWithProgress.test.ts` (8) |
| Cuatro estados, «procesando» ≠ «completado», reintento, axe | `FileUploadProgress.test.tsx` (14) |
| Trituradora: final único, respaldo de tiempo, movimiento reducido | `FileShredder.test.tsx` (4) |
| Quitar, bloqueo durante la subida, error y reintento, foco | `FileUpload.test.tsx` (5 nuevas) |
| Flujos reales de V-05, V-04 y V-08 con MSW | 8 pruebas de integración nuevas |
| Subida por red real (servidor HTTP local desechable) | 2 KB y 9,5 MB recibidos completos, preflight CORS correcto, 413 normalizado |

Limitaciones: jsdom solo emite un evento de progreso (100 %), por lo que el avance gradual se verifica en un navegador real (con limitación de red en DevTools). No se subieron archivos al entorno `:8000` para no modificar sus datos. Los límites son coherentes: `client_max_body_size 15M` en nginx y 10 MB en la aplicación.

## 7. Propuesta descartada: eliminación real de documentos subidos (backend)

> **Descartada por el responsable el 2026-12-08.** No se implementa ni el DELETE, ni el retiro lógico, ni la migración. Se sustituye por la previsualización y confirmación antes del envío (`docs/frontend/PLAN_PREVISUALIZACION_DOCUMENTOS_DK010.md`). Se conserva el diseño solo como registro.

- **Endpoint:** `DELETE /api/v1/peticiones/{id}/documento/{version}/` (misma ruta que la descarga por versión).
- **Qué se elimina:** solo la versión **vigente** de una petición documental. Quedan fuera las subsanaciones ya evaluadas y la declaratoria (los documentos de resoluciones son inmutables).
- **Cuándo:** solo mientras el expediente está en `BORRADOR` y la petición en `CARGADO`. Una vez enviado, el documento es evidencia del trámite.
- **Quién:** quien lo subió (`subido_por`), con las mismas reglas de carga (estudiante propietario o Secretaría de Carrera de la misma carrera en peticiones asignadas a la Secretaría). Un documento ajeno responde 404 (IDOR), igual que la descarga.
- **Efecto (recomendado: retiro lógico):** la versión deja de ser vigente y se registra quién la retiró y cuándo. Si existe la versión anterior, vuelve a ser vigente; si no, la petición vuelve a su estado previo (`SOLICITADO` o `PENDIENTE`). El PDF se conserva en el almacenamiento privado y queda auditado, coherente con «sin perder versiones».
- **Requiere:** una migración (dos campos anulables, `retirado_en` y `retirado_por`), el servicio y la vista, OpenAPI, pruebas (SQLite y PostgreSQL) y, en el frontend, el listado de la versión vigente con «Eliminar» y la trituradora **después** del 204 real, sin quitarla de la lista si el servidor lo rechaza y sin solicitudes duplicadas.
- **Despliegue:** el backend de `:8000` es anterior a `develop` (migraciones hasta `0003`). Verlo funcionando allí exige reconstruirlo y migrar, ligado a O1–O8, con su propia autorización.
- **Reparto propuesto:** B1 servicio, vista y migración → Dan1el17; B2 pruebas y OpenAPI → JuanCalopinoo; B3 interfaz con la trituradora sobre documentos subidos → a definir según el equilibrio acumulado.
