# CLAUDE.md — Instrucciones para Claude Code (SGT-SIAAF)

Lee primero `AGENTS.md` (raíz). Resumen operativo para ti:

## RG-001 — Regla general de distribución del trabajo, autoría y commits (lectura obligatoria)

Antes de **cualquier** nueva implementación, modificación, refactorización, corrección o mejora, aplica RG-001: planifica y presenta la matriz de reparto entre los cinco integrantes (§2, §11), con commits equilibrados (±1 por ciclo, compensando el acumulado), `git commit --author` del integrante asignado, R0yalCode como committer y Claude Code **nunca** como autor, committer ni coautor (§7.1). No empieces a modificar archivos sin esa planificación. Compatibilidad con DK-010 y mecanismo de lectura: Anexo A de la regla. Texto íntegro (importado automáticamente en cada sesión):

@docs/normativa/REGLA_GENERAL_DISTRIBUCION_TRABAJO_Y_AUTORIA.md

## Antes de trabajar

- **Paso 0:** confirma que tienes RG-001 en contexto (sección anterior); si la importación no se cargó, lee `docs/normativa/REGLA_GENERAL_DISTRIBUCION_TRABAJO_Y_AUTORIA.md` íntegro antes de seguir.
- Lee, en orden: `AGENTS.md` → `specs/003-frontend-titulacion/clarify.md` → `specify.md` → `plan.md` → `tasks.md` (§18 orden, §19 DoD). Con UI: `diseno-ui/ui/titulacion-v2/especificaciones/01…08`.
- Elige **una tarea** de `tasks.md` del primer lote pendiente de §18; confirma su Estado en §3/§6+ antes de empezar.

## Máximas

1. **Frontend only.** `backend/`, `openapi.yaml`, migraciones Constitución y specs 001 (la `002` y la futura `004` **no existen**; si aparecieran, la prohibición aplica igual) intocables; nada de endpoints/campos/estados inventados.
2. **Cero simulación** (CA-G-01): sin datos/usuarios/estados demo; ni "En revisión" ni "Proyecto de Emprendimiento"; sin porcentajes que el backend no provea.
3. **Prototipos A/B**: solo referencia visual y de tono; prohibido copiar su HTML/CSS/JS. Escribe React desde cero con `tokens.css` (FE-T006) y los tokens de `especificaciones/01`.
4. **Sin dependencias nuevas** sin autorización humana. **Git**: sigue obligatoriamente la sección "Flujo Git" de este archivo. Prohibido implementar tareas no autorizadas (las de BE-x nunca; FE-T1213 Bloqueada).
5. **FE-T1213 (409/412/428) bloqueada** por BE-11: no la toques. El backend no ofrece renovación de sesión: no implementes refresh automático ni logout de servidor inventados (re-login al expirar; `plan.md` §6).
6. Estados de error según `especificaciones/08`, `specify.md` §9.3 y `docs/frontend/ERROR_PAGES.md`: 401 es la página `/sesion-expirada` tras cerrar la sesión (DEC-17B, 2026-11-24; enmienda la regla anterior «aviso + `/login`»); 403 en vista (`QueryErrorView`, enlace a V-09; ruta sin rol → V-09); 404 sí es página; 500/503/timeout/sin conexión/datos en vista con reintento real y controlado; formularios con `InlineAlert` (400/422; 409/412/428 solo si BE-11 se autoriza).

## Flujo de trabajo

1. Implementa la tarea en `frontend/` respetando estructura de `plan.md` §4 y rutas de `specify.md` §6.
2. Verifica: `npm run lint` → `npm run typecheck` → `npm run test` (+ `npm run build` si aplica). Todo verde o no es "Hecha".
3. Actualiza `tasks.md`: Estado + evidencia (comandos/pruebas) + dependencias desbloqueadas.
4. **Detente al final del lote** y resume qué hiciste, qué quedó bloqueado y qué decisión necesitas del humano.

## Flujo Git (obligatorio, confirmado por el responsable el 2026-11-11)

Jerarquía de ramas: **`main`** (principal) → **`develop`** (se deriva de `main`) → **ramas de trabajo** (se derivan de `develop`, una por funcionalidad o tarea).

1. **Rama de trabajo**: parte de `develop` actualizada (`git switch develop && git pull --ff-only origin develop`, luego `git switch -c <tipo>/<descripcion>`). Tipos: `feat/`, `fix/`, `docs/`, `refactor/`, `security/`, `test/`, `build/`, `ci/`. Nunca trabajes ni hagas commits directamente sobre `main` o `develop`.
2. **Commits** en la rama de trabajo, en formato Conventional Commits: título `tipo(ámbito): descripción breve` + **descripción técnica** en el cuerpo (qué se hizo, archivos/módulos afectados, validaciones *realmente ejecutadas* con su resultado, limitaciones y pendientes). Agrega rutas explícitas (nunca `git add .`) y no incluyas cambios locales ajenos a la tarea. **Autoría:** según la sección "Equipo, autoría y distribución del trabajo" (autor real + `Co-authored-by` solo entre integrantes que contribuyeron). Es un repositorio de trabajo académico: **no añadas** menciones a Claude/IA, coautoría de Claude ni firmas de herramientas en commits, merges, PR ni releases.
3. **Fusión en `develop`**: al terminar y verificar la tarea, publica la rama y fusiónala en `develop` con `git merge --no-ff`, con un mensaje de merge que tenga título y descripción (qué integra la rama y cómo se validó). Publica `develop`. La rama de trabajo solo se elimina siguiendo la regla 7.
4. **Fusión `develop` → `main`: SIEMPRE PREGUNTA ANTES.** Tras integrar en `develop`, pregunta expresamente al responsable: "¿Quieres fusionar `develop` con `main`?". **Solo con su confirmación explícita** fusiona con `git merge --no-ff develop` en `main`, usando un mensaje profesional con título (p. ej. `release(<hito>): <resumen>` o `Merge develop into main: <resumen>`) y una descripción que liste los cambios integrados, las validaciones y los pendientes. Publica `main` y luego alinea `develop` con `main` (`git merge --ff-only main` en `develop` + push). Sin confirmación, `main` no se toca.
5. **Prohibido** `--force`, reescribir historial publicado, desactivar protecciones o resolver conflictos con operaciones destructivas. Si algo bloquea (permisos, conflictos, protección de ramas), detente y reporta.
6. **Versionado COSMOS (SemVer + hitos astronómicos; DK-011, detalle en `SIAAF-KNOWLEDGE/15-GIT-AND-WORKFLOWS/COSMOS_VERSIONING.md`).** La fuente única de verdad es `COSMOS_REGISTRO.json`, que valida `scripts/cosmos/cosmos.py`.
   - **Tras cada merge en `main`:** ejecuta `python3 scripts/cosmos/cosmos.py proponer`, que identifica los cambios desde la última versión, propone el incremento MAJOR/MINOR/PATCH (según magnitud y compatibilidad, no según el nombre) y lista los hitos disponibles con su temática, y comprueba que la versión y el hito no estén asignados y que el commit pertenezca a la historia principal de `main`. Si solo cambió documentación, **no hay versión** (DK-005).
   - **Formato:** etiqueta **anotada** `vX.Y.Z`, sin sufijos, sobre el **commit exacto** de la entrega en la historia principal de `main`. Primera línea del mensaje y título de la GitHub Release: `HITO vX.Y.Z — Título`. Un hito por versión, elegido por el **propósito dominante** de la entrega (DK-012); nunca un nombre fuera del catálogo ni ya asignado. Solo la versión más alta es Latest.
   - **Autorización:** pregunta antes de etiquetar, igual que antes del merge en `main` («¿Autorizas publicar `HITO vX.Y.Z` sobre `<commit>`?»). Sin un sí explícito no se crea ni se publica ninguna etiqueta ni release.
   - **Con autorización:** `registrar` y commit del registro *antes* de publicar → `publicar vX.Y.Z` (simulación) → `publicar vX.Y.Z --ejecutar --confirmar vX.Y.Z` (etiqueta, push normal y release) → `marcar-publicada vX.Y.Z` (comprueba etiqueta y release) y commit del registro.
   - **Inmutabilidad:** las etiquetas publicadas no se mueven, borran ni reemplazan; un error se corrige con una versión nueva.
   - **Retrospectivas:** solo con el commit histórico verificado y autorización expresa; se identifican como tales y conservan la fecha real de la entrega.
   - **Serie `0.x`:** es la etapa previa a la versión estable. `v1.0.0` solo cuando el equipo declare formalmente la primera versión estable (decisión registrada y campo `primera_version_estable`).
   - **Coherencia:** `cosmos.py verificar` debe pasar antes de cualquier publicación. Las tablas de `COSMOS_VERSIONING.md` se generan con `documentar`, nunca a mano.
7. **Limpieza de ramas tras integrar en `develop` (DK-013; detalle en `SIAAF-KNOWLEDGE/15-GIT-AND-WORKFLOWS/GIT_POLICY.md` § "Limpieza de ramas tras la integración").** Una rama de trabajo puede eliminarse local y remotamente **solo si se cumplen todas** estas condiciones:
   1. La integración está confirmada en `develop` local **y** remoto.
   2. Todos los commits de la rama están en `develop` (`git rev-list --count origin/develop..<rama>` = 0).
   3. No hay commits exclusivos ni cambios pendientes en la rama.
   4. Las validaciones posteriores a la integración terminaron correctamente.
   5. La rama no contiene trabajo adicional que deba conservarse.
   6. La eliminación no afecta a `main`, `develop`, ramas históricas, ramas de referencia ni a otras tareas.

   **Procedimiento:**
   1. Comprobar el estado de la rama.
   2. Eliminar primero la rama local con `git branch -d <rama>`, que se niega a borrar si queda trabajo sin integrar.
   3. Eliminar la remota con `git push origin --delete <rama>`, solo después de confirmar que la integración está publicada.
   4. Verificar que ambas referencias desaparecieron.
   5. Confirmar que sus commits siguen accesibles desde `develop`.
   6. Registrar la integración y la eliminación en la bitácora de la sesión o en el informe de la tarea.

   **Restricciones:**
   - Nunca eliminar `main` ni `develop`.
   - Nunca eliminar ramas con trabajo pendiente o commits exclusivos.
   - No eliminar ramas históricas o de referencia sin autorización expresa (p. ej. `integracion/develop-en-main` o `release/*`).
   - No borrar etiquetas ni releases.
   - Prohibido `git branch -D`, `git push --force`, `git clean`, `reset --hard` y `git add .`.
   - Durante una integración solo se elimina la rama integrada, ninguna otra.

### Equipo, autoría y distribución del trabajo (política permanente, DK-010)

Esta política complementa el Flujo Git; no anula ni debilita ninguna de sus restricciones (protección de cambios locales, sin operaciones destructivas, sin commits/push/merges/cambios de rama fuera del alcance autorizado, sin tocar archivos restringidos, sin sobrescribir trabajo de otros integrantes).

**Integrantes** (identidad de referencia; no inventes nombres personales ni alteres los correos):

| GitHub | Correo |
|---|---|
| R0yalCode (responsable del repositorio) | royel.jima@unl.edu.ec |
| JuanCalopinoo | Juan.calopino@unl.edu.ec |
| 7777-C | markgonzalez20062@gmail.com |
| Dan1el17 | steeven.pardo@unl.edu.ec |
| JJOC3S | jimmy.ontaneda@unl.edu.ec |

**Autoría:**

- **Modalidad ordinaria:** el **autor** del commit es el integrante que implementó realmente el cambio. Trabajo individual → solo su autoría. (Para la modalidad centralizada, ver más abajo.)
- Si varios integrantes contribuyeron realmente al mismo cambio: autor = autor principal, y al final del mensaje un trailer por cada colaborador: `Co-authored-by: Identificador <correo>` (identificador y correo exactos de la tabla).
- Nunca agregues por defecto a los cinco integrantes, ni atribuyas a nadie contribuciones que no hizo o tareas que no le fueron asignadas.
- Claude Code es una herramienta de asistencia: **nunca** figura como autor, committer ni coautor.
- Usa la identidad Git de un integrante (`--author`) solo con la autorización del responsable. En la modalidad centralizada, esa autorización es la asignación expresa de la tarea por R0yalCode (enmienda de DK-010, 2026-11-12). No modifiques la configuración Git (global ni local) para ello.
- No modifiques commits anteriores ni agregues autores retroactivamente: la regla 5 (prohibido reescribir historial publicado y `--force`) sigue siendo absoluta.

**Antes de cada commit:** `git status` → diff completo → identificar qué archivos/partes hizo cada integrante → comprobar que no entren cambios ajenos → verificar la identidad Git (`git config user.name/user.email`, `git var GIT_AUTHOR_IDENT`/`GIT_COMMITTER_IDENT`) → fijar autor y coautores según contribuciones verificables (si no puedes verificarlas, **pregunta** antes de commitear) → mensaje Conventional Commits descriptivo.

**Distribución del trabajo (en cada funcionalidad pendiente; objetivo: que los cinco tengan oportunidades reales de contribuir y generar sus propios commits):**

1. Analiza la funcionalidad y divídela en tareas técnicas concretas (componentes, servicios, endpoints, pruebas o documentación).
2. Propón el integrante más adecuado para cada tarea según su alcance técnico, dependencias y responsabilidades en curso, con carga equilibrada entre los cinco. **Rota las categorías**: no asignes siempre el mismo tipo de trabajo a las mismas personas.
3. Para cada tarea indica: integrante responsable, archivos/componentes, resultado esperado, pruebas y validaciones, y commit individual previsto con su autor real (plantilla en `GIT_POLICY.md` § Distribución de tareas).
4. Evita que dos integrantes modifiquen los mismos archivos a la vez sin coordinación.
5. La propuesta **no es trabajo ejecutado**: solo pasa a asignada cuando el responsable (R0yalCode) la aprueba expresamente. Nunca registres que alguien hizo algo que no hizo.
6. Modalidad ordinaria: cada integrante desarrolla y valida su parte antes de integrarla. Solo después de verificar lo realmente realizado, y con autorización, prepara el commit con la identidad (`--author`) del integrante que lo implementó (coautores si la contribución fue compartida). El committer es quien ejecuta el commit. Modalidad centralizada: ver la subsección siguiente.
7. Registra quién hizo cada parte (tarea, bitácora de sesión y autoría del commit).

**Modalidad de implementación centralizada (enmiendas de DK-010 del 2026-11-11 y 2026-11-12, autorizadas por el responsable):**

- **Habilitación:** solo cuando el responsable del proyecto la autoriza expresamente para una funcionalidad concreta y su reparto de tareas aprobado. Sin esa autorización rige la modalidad ordinaria. **Desde el 2026-12-07, RG-001 es la autorización general y permanente del responsable para esta modalidad en los trabajos nuevos** (cada reparto sigue requiriendo su aprobación por R0yalCode); una decisión expresa distinta para una fase concreta prevalece (RG-001 §13 y Anexo A.2).
- **Ejecución:** Claude Code implementa los bloques técnicos asignados a los integrantes; no es obligatorio que cada integrante ejecute personalmente los cambios de código.
- **Un commit independiente por tarea del reparto**, con `git commit --author="<Identificador> <correo>"` usando **exclusivamente** la tabla de integrantes. Cada commit contiene solo archivos de su bloque: no se mezclan bloques ni se atribuyen a un integrante cambios de otro bloque. Si un cambio no puede separarse por bloques, se detiene y se pregunta.
- **Significado de la atribución:** en esta modalidad el autor Git identifica al **integrante responsable de la tarea** (política de contribución delegada del equipo), **no** a quien escribió materialmente el código. La ejecución material corresponde a Claude Code; el committer es la identidad Git configurada en el equipo que ejecuta el commit (hoy, R0yalCode). Nunca se afirma que el integrante escribió personalmente el código.
- **Constancia obligatoria:** el plan de la funcionalidad y la bitácora de sesión registran que la implementación fue centralizada por Claude Code, la autorización del responsable (fecha) y la correspondencia commit ↔ tarea ↔ integrante. El cuerpo del commit incluye la línea `Modalidad: implementación centralizada (DK-010, enmienda 2026-11-11) · Tarea <ID> · responsable <Identificador>`. Se mantiene la regla 2: Claude Code no figura como autor, committer ni coautor, ni se nombra a la IA en commits, merges, PR o releases.
- **Autorización por asignación (enmienda de DK-010, 2026-11-12, decisión expresa del responsable):** la asignación expresa de una tarea por R0yalCode a un integrante es **autorización suficiente** para atribuirle, como autor Git, los commits de esa tarea. **No se requiere** notificación individual al integrante, confirmación de recepción, respuesta o aceptación, ni evidencia de comunicación (GitHub, correo, chat o reuniones). Reparto de funciones:

  | Elemento | Responsable |
  |---|---|
  | Asignación de la tarea | R0yalCode |
  | Ejecución material del código | Claude Code |
  | Autor Git (`Author`) | Integrante al que se asignó la tarea (identidad exacta de la tabla) |
  | Committer Git (`Committer`) | R0yalCode |
  | Revisión y autorización de integración | R0yalCode |

  Cada commit corresponde **solo** a la tarea asignada y a su responsable. Si la asignación es ambigua (tarea sin responsable, dos responsables posibles o cambios que no pertenecen a ninguna tarea asignada), se detiene y se pregunta: nunca se inventa una atribución.
- **Sin efectos retroactivos:** solo rige para trabajos futuros autorizados en esta modalidad. Siguen vigentes la regla 5 (prohibidos `--force` y sus variantes y reescribir historial publicado), la prohibición de push, merge y rebase de ramas publicadas sin autorización expresa, y la prohibición de modificar commits históricos para adaptar sus autores.

Detalle y ejemplos: `SIAAF-KNOWLEDGE/15-GIT-AND-WORKFLOWS/GIT_POLICY.md`.

## Estado actual (2026-11-05)

**F0 cerrada.** FE-T001…T010 y FE-T1210: Hechas, con evidencia (lint/typecheck/test/build en verde; 24/24 pruebas). D-FE-01 resuelto: causa raíz = botón `aria-label="Abrir navegación"` visible solo vía `@media (max-width:768px)`; jsdom usa `window.innerWidth=1024` fijo y no implementa `window.matchMedia`, por lo que el elemento queda fuera del árbol de accesibilidad en la suite (nombre accesible computado `""` por la especificación WAI-ARIA para elementos ocultos, no un bug de jsdom/dom-accessibility-api); corregido solo en `AppLayout.test.tsx` (consulta por atributo en vez de rol/nombre para esa aserción). D-FE-02/04 resueltos (`src/index.css` eliminado, `index.html` con `lang="es"`/título institucional). D-FE-03 resuelto (`README.md` real).

**F1 cerrada.** FE-T011…T017 (auth: JWT, `AuthContext`, cliente HTTP, endpoint de login + MSW, guardas de ruta, redirección por rol, logout): Hechas.

**F2 cerrada.** FE-T019…T028 (UI Kit: 170/170 pruebas, cobertura `components/ui` 96,12%): Hechas.

**F2.5 cerrada (2026-11-05).** FE-T1211 (404), FE-T1212 (401/403/500/503 con reintento real vía `presentApiError`), FE-T1214 (mascotas): Hechas. FE-T1213 (409/412/428) sigue **Bloqueada** por BE-11, sin tocar. Mascotas del prototipo B autorizadas bajo condiciones explícitas (DEC-15 en `clarify.md`): 403/404 integradas visualmente; 401/500/503 copiadas y documentadas sin integración visual (no hay páginas independientes para esos códigos). P2-3 (401 de login disparaba cierre de sesión global) corregido vía `skipAuthHandler`.

**V-01 cerrada (2026-11-05).** FE-T101…T104 (formulario de login, integración/persistencia, errores/carga/accesibilidad, pruebas): Hechas. `RedirectIfAuthenticated` conectada a `/login` (pendiente de la auditoría F1, resuelto). 22 pruebas nuevas.

**V-02 cerrada (2026-11-05).** FE-T201…T206 (dashboard del estudiante: estructura, bandeja BORRADOR/OBSERVADA, notificaciones, accesos rápidos locales, estados/errores, pruebas): Hechas. BE-05 (perfil + historial completo) sigue sin autorizar, pero no bloqueó esta vista porque la bandeja (`GET /expedientes/bandeja/`) y las notificaciones (`GET`/`PATCH /notificaciones/`) ya son accesibles al rol ESTUDIANTE (`RBAC_MATRIX`, verificado contra el código real). Discrepancia documentada: `GET /notificaciones/` no está paginado en el backend real, a diferencia de lo que indican `specify.md` y `openapi.yaml`. 29 pruebas nuevas.

**V-03 cerrada (2026-11-05).** FE-T301…T306 (crear solicitud: formulario con `carrera_id` UUID manual —sin catálogo, BE-10—, integración real con `POST /expedientes/`, manejo de errores incl. "expediente activo" (400, no 409), protección real ante doble creación, borrador local, éxito/redirección, pruebas): Hechas. 24 pruebas nuevas.

**V-04 cerrada (2026-11-05).** FE-T401…T411 (expediente y requisitos: cabecera/timeline con datos reales, detalle+peticiones, checklist con 403 real para ESTUDIANTE, enviar/observar/evaluar/subsanar, descarga autenticada, matriz de acciones por rol/estado, invalidación, pruebas): Hechas. **INC-21**: varias excepciones de dominio en observar/evaluar/subsanar responden HTTP 500 real (no 400/404) aunque describen reglas de negocio — se muestra siempre el mensaje real del backend. **Limitación crítica documentada (no resuelta modificando el backend):** ESTUDIANTE y SECRETARIA_CARRERA no tienen ningún endpoint accesible para descubrir el `checklist_verification_id` que requiere la subsanación (`GET .../checklist/` es 403 para ambos); solo ADMINISTRADOR reúne lista+escritura en la práctica. 51 pruebas nuevas; 328/328 totales, sin regresiones.

V-05 y fases posteriores (F3 restante, F4+) **sin iniciar**; requieren autorización explícita independiente. Orden en `tasks.md` §18.


**Bóveda SIAAF-KNOWLEDGE (2026-11-11).** Construida en `SIAAF-KNOWLEDGE/` (informe: `00-CORE/BUILD_REPORT.md`). Hallazgos sin resolver que afectan a tareas futuras: no existe la transición `ENVIADA→EN_VERIFICACION` por API (GAP-STATE-01); ~~`RESPONSABLE_DEPENDENCIA` no tiene celdas RBAC~~ (resuelto el 2026-12-07: rol retirado del MVP, ver «Fase RR» abajo); la suite frontend mostró intermitencia (1 de 3 ejecuciones con 6 fallos).

**Fase AX (2026-11-26, DK-010 centralizada).** AX-A (accesibilidad global) y AX-B (control del sidebar junto al logo) están en `develop` (`b1f4f10`) y aceptadas por el responsable. **INC-23** («Leer página» sin voz) se **cerró el 2026-11-26** (`7df33f2`, motor `features/accesibilidad/motorLectura.ts`) tras la confirmación manual del responsable. Causa: Brave en Linux sin `--enable-speech-dispatcher` no tiene voces y la aplicación lo ocultaba. Las pruebas de lectura usan síntesis simulada: un cambio en el motor exige una nueva verificación manual con audio. **INC-24 sigue abierta.** Merge en `develop` rama por rama, con autorización expresa. Plan, reparto e incidencias: `docs/frontend/PLAN_ACCESIBILIDAD_ASISTENTE_DK010.md`.

**Fase RF (2026-12-03, DK-010 centralizada).** Refactorización integral del frontend (color semántico, skeletons y animaciones, responsive, WCAG 2.2, teclado e integración). Auditoría y plan aprobados (DEC-19): `docs/frontend/AUDITORIA_REFACTORIZACION_RF.md` y `docs/frontend/PLAN_REFACTORIZACION_RF_DK010.md`. Reparto: RF-1 JJOC3S, RF-2 Dan1el17, RF-3 7777-C, RF-4 R0yalCode, RF-5 JuanCalopinoo y RF-6 integrador central (autor R0yalCode). AX-F se incorpora a RF-6. La DEC-17 duplicada se separó en DEC-17A (carrera) y DEC-17B (página 401). **RF-6a integrada en `develop`** (merge `3b8283c`, 2026-12-03; CI y Security correctos; PR #33 cerrado). **RF-1 integrada en `develop`** (merge `3e796a6`, 2026-12-03; 4 commits de JJOC3S; CI y Security correctos; PR #34 cerrado). `develop` en `eb9ddd7`; ramas de trabajo integradas eliminadas el 2026-12-03 (quedan `main`, `develop` y `feat/dashboard-estudiante`). RF-2…RF-5 esperan autorización. AX-F sigue pendiente de cierre (RF-6b), tras verificar AX-A…AX-D y corregir INC-24. Cada tarea RF necesita autorización expresa antes de empezar y antes de su merge; se trabaja siempre en worktrees desde `develop`, nunca en la carpeta principal (desfasada).

**Fase RR (2026-12-07, DK-015; DK-010 centralizada por instrucción expresa del responsable).** `RESPONSABLE_DEPENDENCIA` **se retiró del MVP y de la configuración RBAC**: no es una funcionalidad pendiente. Decisión del responsable en aplicación de DEC-02, Opción A (DK-015). Prácticas, idioma B1 y Tesorería (`ART235-02/03/05`) los tramita la Secretaría de Carrera como responsable de trámite (recibe la solicitud de emisión de su carrera y puede cargar el PDF), sin emitirlos institucionalmente. El MVP tiene 7 roles; la Opción B (roles emisores propios) sigue siendo una posibilidad futura no aprobada. Integrada en `develop` (merges `dc01db6`, `bd97073`, `24b05a1`, `5813a5d` y `ec37400`; CI y Security correctos), con las migraciones `peticiones/0004` (datos), `peticiones/0005` y `authentication/0005` (esta última exige la baja lógica previa de las cuentas del rol con `retirar_cuentas_responsable_dependencia`). Pendiente en `:8000`: O1–O8 (respaldo y restauración de los 37 PDF de prueba, manifiesto, baja lógica de las 11 cuentas y `migrate`), con autorización específica; la eliminación física de esas cuentas no está autorizada. Detalle: `docs/auditorias/` y `SIAAF-KNOWLEDGE/09-SESSION-LOGS/2026/2026-12-07-retirada-responsable-dependencia.md`.

## Política de consulta del conocimiento SIAAF-KNOWLEDGE

La bóveda `SIAAF-KNOWLEDGE/` (raíz del repo, bóveda Obsidian oficial) es la fuente central de conocimiento documental. Misma bóveda y mismas reglas para OpenCode (`AGENTS.md`).

Antes de iniciar una tarea (recuperación progresiva; no releas lo que ya está en contexto):

1. `SIAAF-KNOWLEDGE/00-CORE/MASTER_INDEX.md`: localiza el área (arranque mínimo: `00-CORE/SYSTEM.md`).
2. `SIAAF-KNOWLEDGE/00-CORE/CURRENT_STATE.md`: solo el contexto general.
3. La nota específica del módulo o proceso, y desde ella requisitos, decisiones, auditorías o trazabilidad, **solo** si hacen falta.
4. Con el MCP `obsidian` disponible: `search_notes` → `read_note` (`metadataOnly`) → `read_note` (`heading`); edita con `patch_note`/`append_to_note`. Sin MCP: lee directamente los `.md` (grep + rango de líneas). Nunca bloquees una tarea por falta de MCP.
5. Fuentes originales por sección (rutas en `90-ORIGINAL-SOURCES/SOURCE_CATALOG.md`).
6. **Verifica siempre el código real**: el código y las pruebas ejecutadas mandan sobre la documentación para el estado de implementación; la normativa y las specs, para los requisitos. Si chocan, registra la contradicción en `13-TRACEABILITY/DOCUMENT_TRACEABILITY.md`; no la resuelvas inventando.

No leas toda la bóveda ni todo el repositorio. No copies a la bóveda `.env`, secretos, tokens, claves, PDF de `media/private/` ni datos personales.

Al finalizar una tarea, actualiza **solo** las notas afectadas según `15-GIT-AND-WORKFLOWS/KNOWLEDGE_MAINTENANCE.md` (cambios, pruebas con resultados reales, decisiones, evidencias, pendientes, commits).