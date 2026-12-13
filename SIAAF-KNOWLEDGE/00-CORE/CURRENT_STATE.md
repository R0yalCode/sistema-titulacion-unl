---
system: SGT-SIAAF
type: current-state
status: active
source: verified-code + tasks.md + test-runs
last_verified: 2026-12-12
---

# Estado actual del proyecto

> Instantánea general del **2026-11-11**, con la integración del **2026-11-22** añadida abajo. Actualizar al cerrar cada tarea ([[KNOWLEDGE_MAINTENANCE]]).

## Demostración institucional integral del 2026-12-12 (rama local `feat/demo-institucional-integral`; activa en `:8000`, **sin integrar**)

Mensajería interna (`apps/mensajeria`), notificaciones por categoría con tareas que se cierran solas, bandeja y gestión documental de la Secretaría, lectura de los PDF para Abogado, Analista y Decano (cierra H-07) y dataset de 26 cuentas con identidades propias fuera de Git. Migraciones `mensajeria.0001` y `notificaciones.0003`–`0004`, aplicadas en `:8000`.

- Commits DI-1 a DI-10, dos por integrante. Frontend 902/902; backend 1455 en SQLite.
- Detalle: `docs/testing/DEMO_INSTITUCIONAL_INTEGRAL.md`, DK-016 y [[2026-12-12-demo-institucional-integral]].

## Dataset institucional de pruebas del 2026-12-12 (integrado en `develop`; cargado en `:8000`)

25 cuentas ficticias: 3 escenarios por cada uno de los 7 roles y 4 estudiantes de apoyo, con 6 expedientes y 33 PDF completos (1,26 MB; antes 806 MB). `:8000` está migrado (`authentication.0008`, `peticiones.0005`) y ejecuta el backend de esta versión, con «Mi perfil» activo. Comandos: `seed_sgt_siaaf` y `limpiar_datos_prueba`. H-07 (Abogado y Analista no abrían los PDF) se resuelve en la fase del apartado anterior.

- Commits: DS-1 7777-C `78597a1`, DS-2 JuanCalopinoo `9f9462b`, DS-3 JJOC3S `588a815`, DS-4 Dan1el17 `ec4fbf8`, DS-5 R0yalCode.
- Detalle: `docs/testing/DATASET_PRUEBAS_INSTITUCIONAL.md` y [[2026-12-12-dataset-institucional]].

## Refinamiento de «Mi perfil» del 2026-12-11 (integrado en `develop`)

Sustituye la disposición y los diez accesorios descritos en el apartado siguiente. La vista principal es solo informativa; `/estudiante/perfil/editar` y `/perfil/editar` reúnen fotografía, accesorio y banner (cada uno «Sin accesorio» o «Graduación») con un único guardado. Banner persistido en `banner_perfil` (migración `authentication.0007`), aplicada solo en la copia de prueba de `:8001`.

- Commits: N1 JuanCalopinoo `d7fc721`, N2 7777-C `40f50f1`, N3 JJOC3S `1ec7575`, N4 Dan1el17 `6b61dc3`, N5 R0yalCode.
- Suite frontend 878/878; backend en SQLite 1060/1060.
- Cierre: C1 7777-C `85e9c30`, C2 JJOC3S `bf199ad`, C3 Dan1el17 `5936aa2`, C4 JuanCalopinoo `0fc70e5`, C6 Dan1el17 `1b995ce`, C5 R0yalCode. Accesorios antiguos retirados del backend (migración `0008`) y volumen `media_data` corregido a `/app/backend/src/media`.
- Activo en `:8000` desde el 2026-12-12.
- Detalle: `docs/perfil/REFINAMIENTO_MI_PERFIL.md` y [[2026-12-11-refinamiento-mi-perfil]].

## Perfil personalizable y avatar temático del 2026-12-09 (integrado en `develop` el 2026-12-11)

«Mi perfil» único para todos los roles (identidad visual, datos de la cuenta de solo lectura, personalización y seguridad), fotografía validada y normalizada en el servidor (JPEG/PNG/WebP, ≤ 5 MB, WebP 512 sin metadatos, almacenada en `media/private/perfiles/`) y diez accesorios temáticos. `UserAvatar` compone el avatar y `AvatarUsuarioActual` lo muestra en el menú, los paneles y el asistente; se actualiza sin cerrar sesión. API propia sin identificadores: `GET/PATCH /api/v1/auth/perfil/` y `GET/PUT/DELETE /api/v1/auth/perfil/foto/`. Migración `authentication.0006` creada y probada en PostgreSQL desechable, **no aplicada** a la BD activa: en `:8000` la personalización aparece como no disponible (404).

- Commits: P3 7777-C `079fbbb`, P4 7777-C `d6ab990`, P5 Dan1el17 `3abe1f0`, P2 JJOC3S `2d50e7e`, P1 JJOC3S `70e3fea`, P6 JuanCalopinoo `79317bd`, P7 R0yalCode.
- Suite frontend 875/875; backend sin regresiones frente a `develop`.
- Detalle: `docs/frontend/PLAN_PERFIL_AVATAR_TEMATICO_DK010.md` y [[2026-12-09-perfil-avatar-tematico]].

## Carga y revisión en dos columnas del 2026-12-09 (integrada en `develop` `c56e0a8`)

V-05, V-04 y V-08 tienen la carga a la izquierda y, a la derecha, la vista previa con el aviso y la casilla bajo el visor, anclados al pie mientras se revisa. Por debajo de 46rem de ancho del contenedor hay una sola columna. «Quitar archivo» pide confirmación («No, conservar archivo» / «Sí, quitar archivo») antes de la trituradora, y `Modal` apila los diálogos anidados.

- Commits: L1 JJOC3S `62a424f`, L2 7777-C `e213495`, L3 Dan1el17 `872efa0`, L4 JuanCalopinoo `d88fb1a`, L5 R0yalCode.
- Suite 812/812.
- Detalle: `docs/frontend/PLAN_LAYOUT_DOCUMENTOS_LATERAL_DK010.md` y [[2026-12-09-layout-documentos-lateral]].

## Previsualización de documentos del 2026-12-09 (integrada en `develop` `e6e37c4`)

Vista previa local del PDF con pdf.js (`pdfjs-dist` 6.5.438, autorizada), aviso institucional y casilla «He revisado el documento y confirmo que es el correcto», obligatoria y ligada al archivo exacto, en V-05, V-04 (nuevo botón «Enviar subsanación») y V-08. Commits: P1 Dan1el17 `389e183`, P2 JuanCalopinoo `8cb906d`, P3 JuanCalopinoo `26fa34d`, P4 Dan1el17 `0ba0805`, P5 R0yalCode. Suite 798/798. **Descartado** el borrado o retiro lógico de documentos ya enviados (sin DELETE ni migración). Detalle: `docs/frontend/PLAN_PREVISUALIZACION_DOCUMENTOS_DK010.md` y [[2026-12-09-previsualizacion-documentos]].

## Microanimaciones de archivos del 2026-12-08 (integradas en `develop` `b52184b`)

Subida con progreso real (`uploadWithProgress`, XMLHttpRequest; M1 JJOC3S `ce90943`), icono que se llena y cuatro estados (`FileUploadProgress`; M2 7777-C `ff9c786`), trituradora para quitar un archivo aún no enviado (`FileShredder`; M3 7777-C `83f8919`) e integración en V-05, V-04 y V-08 (M4 JJOC3S `a56ff0e`); M5 documentación (R0yalCode). Suite 762/762. El backend no tiene DELETE; la eliminación de documentos ya subidos se **descartó** el 2026-12-08. Detalle: `docs/frontend/PLAN_MICROANIMACIONES_ARCHIVOS_DK010.md` y [[2026-12-08-microanimaciones-archivos]].

## Correcciones de RG-001 del 2026-12-08

Correcciones documentales tras integrar RG-001, en modalidad centralizada: T1 cabecera sin espacios finales (JJOC3S `512f8eb`), T2 modalidad real de la fase RR en el Anexo A.2 (7777-C `02d4eab`), T3 estado de `RESPONSABLE_DEPENDENCIA` en `CLAUDE.md` (Dan1el17 `476a656`) y T4 plan y bitácora (JuanCalopinoo). Detalle: `docs/normativa/PLAN_CORRECCIONES_RG001_DK010.md` y [[2026-12-08-correcciones-rg001]].

## Fase RR del 2026-12-07 (retirada de `RESPONSABLE_DEPENDENCIA`, DK-015)

Retirada del rol del MVP y aplicación de DEC-02, Opción A, ejecutada en modalidad centralizada (`--author` del integrante asignado; R0yalCode committer). Integradas en `develop`: A (RR-1 R0yalCode `e750d7f` + RR-2 JuanCalopinoo `6af0145`, merge `dc01db6`), B (RR-4 Dan1el17 `73aa297`, `29515ce`, merge `bd97073`), C (RR-3 7777-C `a4eb2b2`, merge `24b05a1`) y D (RR-5 JJOC3S `91cd122`, merge `5813a5d`); E (RR-0 + RR-6) es la rama de documentación. Pendientes: operaciones O1–O8 en `:8000` (respaldo de los 37 PDF de prueba, baja lógica de las 11 cuentas con manifiesto y `migrate`) y limpieza de ramas. Detalle: `docs/auditorias/PLAN_EJECUCION_RR_DK010.md` y [[2026-12-07-retirada-responsable-dependencia]].

## Fase RF del 2026-12-03 (DK-010, modalidad centralizada)

Refactorización integral del frontend, en curso. La auditoría (43 hallazgos sobre `develop` `6c9e12f`) y el plan están aprobados (DEC-19): `docs/frontend/AUDITORIA_REFACTORIZACION_RF.md` y `docs/frontend/PLAN_REFACTORIZACION_RF_DK010.md`. Reparto: RF-1 JJOC3S (color y glass), RF-2 Dan1el17 (skeletons y animaciones), RF-3 7777-C (responsive), RF-4 R0yalCode (WCAG 2.2), RF-5 JuanCalopinoo (teclado) y RF-6 integrador central (autor R0yalCode). **RF-6a** (plan, integración de los commits documentales de AX-F, DEC-17A/B y DEC-19) está **integrada en `develop`** con el merge `3b8283c` (2026-12-03), con autorización expresa del responsable. CI y Security correctos tanto en el Draft PR #33 como sobre el merge: frontend 710/710, backend 1263 + 26 omitidas, PostgreSQL 51, OpenAPI; safety 0 vulnerabilidades, bandit y gitleaks sin fugas. GitHub cerró el PR #33 como «merged» de forma automática, sin una segunda fusión. Las ramas temporales `docs/rf-6-plan-y-cierre-ax-f` y `test/ax-f-integracion-regresion`, junto con sus worktrees, se eliminaron (regla 7) → [[2026-12-03-fase-rf-inicio]]. **RF-1** (color semántico, tríada de estados fondo/borde/texto, paleta ADMIN unificada y Liquid Glass coherente; responsable JJOC3S) está **integrada en `develop`** con el merge `3e796a6` (2026-12-03), con autorización expresa del responsable tras su revisión visual en `:8000`. Cuatro commits de JJOC3S (`fc94bc3`, `e63a3d2`, `83af949`, `8e6623a`), committer R0yalCode. Contrastes AA verificados por la prueba automática `frontend/src/styles/contraste.test.ts` en los modos general, ADMIN, alto contraste y fondo claro; el borde de los controles pasa de 2,69:1 a 3,45:1. CI y Security correctos en el Draft PR #34 y sobre el merge: frontend 718/718 → [[2026-12-03-rf-1-color-semantico]]. RF-2…RF-5 y RF-6b sin iniciar; cada una requiere autorización. **AX-F, integrada pero pendiente de cierre** hasta verificar AX-A…AX-D y corregir INC-24 (RF-3).

**Limpieza de ramas y estado del repositorio (2026-12-03, tras RF-1).** `develop` está en `eb9ddd7` (merge del registro documental de RF-1), sincronizada con `origin/develop` (divergencia 0/0), con el árbol limpio y sin operaciones pendientes. Contiene RF-6a (`3b8283c`, cierre administrativo `49b346d`) y RF-1 (`3e796a6`). CI (47234475039) y Security (47234475047) correctos sobre `eb9ddd7`. `main` sigue en `d04094e`, contenida en `develop`. Con autorización del responsable y conforme a la regla 7 (DK-013) se eliminaron con `git branch -d` seis ramas integradas, sin commits exclusivos, junto con sus worktrees: `feat/ax-c-menu-perfil`, `feat/ax-d-asistente-ui`, `feat/ax-d-mascota-responsive`, `fix/inc-23-lectura-voz` (solo locales), y `feat/rf-1-color-semantico-glass` y `docs/rf-1-cierre-documental` (también en el remoto). Sus commits siguen accesibles desde `develop`. Ramas restantes: `main`, `develop` y `feat/dashboard-estudiante` (carpeta principal desfasada, conservada). Respaldos intactos: stash `respaldo-14-docs-worktree-develop-2026-11-23`, `refs/respaldo/rescate-fase0-2026-11-26_162654` (solo local, no publicar) y `~/Respaldos/sgt-siaaf/` (arnés de RF-1 en `2026-12-03_rf-1/`) → [[2026-12-03-limpieza-ramas]].

## Fase AX del 2026-11-26 (DK-010, modalidad centralizada)

AX-A (accesibilidad global, JuanCalopinoo, `8caa4b4`, merge `925a962`) y AX-B (control superior del sidebar, R0yalCode, `62240de`, merge `b1f4f10`) están en `develop`, con CI y Security correctos tras cada merge (frontend 633/633). El responsable las aceptó en revisión manual. «Leer página» falló en esa revisión (INC-23); se corrigió y se **cerró el 2026-11-26** tras la confirmación manual del responsable (`7df33f2`). INC-24 sigue abierta (solapamiento en ≤480 px). AX-C y AX-D están preparadas; AX-E (diseño RAG) y AX-F, pendientes. En remoto solo quedan `main` y `develop` → [[2026-11-26-fase-ax-accesibilidad-sidebar]].

## Integración del 2026-11-22

Design System, portal del estudiante, perfil académico MockSGA, `mi-tramite`, corrección de notificaciones y panel del administrador, integrados por bloques en modalidad centralizada DK-010 → [[2026-11-22-integracion-rediseno-admin]]. Validación: frontend 544/544, backend 1040 aprobadas y 14 omitidas, PostgreSQL 102/102. Pendientes: INC-NOTIF-01 a 03, PROD-ACAD-01 (obligatoria antes de `main`) y el despliegue del puerto 8000, que requiere autorización propia.

## Resumen

| Área | Estado | Detalle |
|---|---|---|
| Backend Fase 1 | **Implementado con brechas** | 6 apps, 17 operaciones API, 12 migraciones → [[02-BACKEND/MODULES|Módulos backend]] |
| Frontend | **F0, F1, F2, F2.5, V-01…V-04 cerradas**; V-05…V-09 y transversales pendientes | [[TASKS]], [[ROUTES]] |
| Seguridad | Controles base implementados (ECLIPSE v0.4.0); VULN-001/002/003 cerradas el 2026-11-11 (INC-01, commit `0a24109`, integrado en `develop`); E2-06 hecha (aprobada con observaciones O-1/O-2/O-3) y E2-01 hecha (inicio de verificación, AUT-02); **PLB-E1-04 + O-2 hecha el 2026-11-11** (errores de dominio sin 500 genéricos, bloqueo expediente → petición → checklist, H-29 corregido; cinco commits en `fix/e1-04-errores-dominio`, modalidad centralizada DK-010; integración local en `develop` sin publicar); VULN-005/006/010 abiertas. Plan backend nuevo: `docs/planificacion-backend/` (etapas E0–E7, decisiones DP-01…DP-17) | [[06-AUDITS/SECURITY/SECURITY_AUDIT|Auditoría de seguridad]] |
| Modalidades TIC/EC | **No implementadas**; normativa sin validar | [[COMPREHENSIVE_EXAMINATION]] |
| KPIs/dashboards | **No implementados** (solo V-02 con datos reales) | [[KPI_CATALOG]] |
| Planificación | DP2: INC-01…INC-09; ruta crítica INC-01→03→04→08/07→09 | [[DP2-PLAN_MAESTRO]] |
| Bóveda SIAAF-KNOWLEDGE | Construida el 2026-11-11 | [[BUILD_REPORT]] |

## Pruebas (última ejecución)

Frontend: 328/328 en la 3.ª ejecución; **1 de 3 ejecuciones falló (6 pruebas): intermitencia sin diagnosticar** → [[REGRESSION_TESTS]]. Backend (2026-11-11, PLB-E1-04 + O-2): `pytest` → 606 aprobadas, 13 fallidas (`test_pdf_generator.py`, `pypdf` ausente, deuda previa); `src/core` 88/88; `tests/` 24 aprobadas + 10 omitidas con SQLite; **PostgreSQL 16.15**: C1–C8 + infraestructura 10/10, `tests/` 34/34. Detalle en [[REGRESSION_TESTS]].

## Bloqueos y decisiones humanas pendientes

1. ~~GAP-STATE-01~~ → **resuelta** por E2-01 (2026-11-11). O-2 → **resuelta** por PLB-E1-04 (2026-11-11). Pendientes: **O-1** (decisión funcional; hoy 409 `regla_pendiente_o1`), H-26 (DP-05b), DP-01b, ~~notificación de cuatro integrantes (DK-010, I-1)~~ (**no requerida** desde la enmienda de DK-010 del 2026-11-12), I-3 (archivos huérfanos) **corregido en `fix/i3-archivos-huerfanos`** (2026-11-12, pendiente de integración), ~~`contracts/openapi.yaml` divergente desde INC-01 (I-4)~~ (**resuelta** el 2026-11-12: copia retirada; canónico `backend/openapi.yaml`, DK-014, [[2026-11-12-reorganizacion-estructural]]).
2. ~~RBAC de `RESPONSABLE_DEPENDENCIA`~~ → **cerrado por DK-015** (2026-12-07: rol retirado del MVP). `CANCELADA` sigue sin operación.
3. BE-01…BE-11 no autorizadas; FE-T1213 bloqueada (BE-11).
4. Validación normativa de los Arts. 39, 40, 212, 216 y 233 para las modalidades.
5. Autorización para iniciar V-05 (siguiente lote del frontend) o INC-01 (seguridad P0).
6. ~~Confirmar la política Git~~ → **confirmada** (DK-008): flujo `main` → `develop` → ramas; preguntar siempre antes de fusionar en `main`.
7. ~~Versionar `DOCUMENTACION/` y `.github/workflows/`~~ → **resuelto** (2026-11-26): `.github/workflows/` ya estaba versionado; `DOCUMENTACION/` se versiona como archivo histórico no vigente en la rama `docs/rescate-arbol-principal` ([[2026-11-26-rescate-arbol-principal]]).

## Próximo paso recomendado por el plan

INC-01 (seguridad P0) en el backend; en el frontend, el siguiente lote de `tasks.md` §18 (V-05), con autorización.
