# Plan técnico de ejecución — Refactorización integral del frontend (fase RF)

- **Estado:** plan **aprobado** por R0yalCode el 2026-12-03. **RF-6a integrada en `develop`** (merge `3b8283c`, 2026-12-03; CI y Security correctos). **RF-1 integrada en `develop`** (merge `3e796a6`, 2026-12-03; commits `fc94bc3`, `e63a3d2`, `83af949` y `8e6623a`, autor JJOC3S). RF-1…RF-5 y RF-6b requieren cada una su propia autorización expresa antes de empezar y antes de su merge en `develop`.
- **Fecha:** 2026-12-03
- **Base:** `develop` en `6c9e12f`. CI y Security están en verde. Antes de crear cada rama se vuelve a sincronizar.
- **Auditoría de origen:** [`AUDITORIA_REFACTORIZACION_RF.md`](AUDITORIA_REFACTORIZACION_RF.md). Los ID C-, L-, M-, R-, A-, K- y Q- remiten a ella.
- **Decisiones del responsable (2026-12-03, registradas como DEC-19 en `clarify.md`):**
  1. Modalidad centralizada DK-010 sin cambios en las reglas de autoría.
  2. Reparto: RF-1 JJOC3S · RF-2 Dan1el17 · RF-3 7777-C · RF-4 R0yalCode · RF-5 JuanCalopinoo · RF-6 integrador central, con R0yalCode como autor de sus commits.
  3. Animación de trituración **solo** al quitar un PDF elegido antes de enviarlo; no se simulan eliminaciones que el backend no ofrece.
  4. Tokens semánticos de estado unificados en todo el frontend, incluido el ADMIN, que conserva su identidad visual de marca.
  5. AX-F se incorpora a RF-6.
  6. DEC-17 duplicada → DEC-17A (carrera) y DEC-17B (página 401).
  7. ExpedientesCard, AccesosRapidos, Table y Radio se conservan. Solo se eliminan si una auditoría individual demuestra que es seguro y necesario. AccesosRapidos no se recupera (lo sustituyó «Mi trámite»).

## 0. Marco común (todas las tareas)

### 0.1 Modalidad y autoría (DK-010, sin cambios)

- Implementación centralizada: Claude Code ejecuta el código.
- **Author** del commit: el integrante asignado, con su identidad exacta de la tabla de `CLAUDE.md`.
- **Committer:** R0yalCode. Claude no aparece como autor, committer ni coautor, ni se menciona en ningún commit.
- El cuerpo de cada commit lleva: `Modalidad: implementación centralizada (DK-010, enmienda 2026-11-11) · Tarea RF-n · responsable <Identificador>`.
- Cada tarea puede tener varios commits, todos del mismo responsable y solo con archivos de su bloque. Si un cambio no se puede separar por bloques, me detengo y pregunto.
- No se reescribe historial, no se usa `--force` y no se modifican los autores de commits anteriores.

### 0.2 Ramas y worktrees (nunca la carpeta principal)

| Tarea | Rama | Worktree |
|---|---|---|
| RF-6a (inicio) | `docs/rf-6-plan-y-cierre-ax-f` | `../sgt-siaaf-rf-6` |
| RF-1 | `feat/rf-1-color-semantico-glass` | `../sgt-siaaf-rf-1` |
| RF-2 | `feat/rf-2-skeleton-microanimaciones` | `../sgt-siaaf-rf-2` |
| RF-3 | `feat/rf-3-responsive-movil` | `../sgt-siaaf-rf-3` |
| RF-4 | `fix/rf-4-accesibilidad-wcag22` | `../sgt-siaaf-rf-4` |
| RF-5 | `feat/rf-5-teclado-atajos` | `../sgt-siaaf-rf-5` |
| RF-6b (cierre) | `test/rf-6-integracion-qa` | `../sgt-siaaf-rf-6` (reutilizado) |

Cada rama sale de `develop` recién actualizada. Las ramas que trabajan en paralelo incorporan `develop` con `git merge develop` (nunca rebase) cuando la tarea anterior ya está integrada.

Estado al 2026-12-03: las ramas y los worktrees de RF-6a y RF-1 ya se eliminaron tras su integración (regla 7). Sus commits siguen en `develop` (`3b8283c`, `49b346d`, `3e796a6` y `eb9ddd7`).

### 0.3 Puerta de calidad común (la ejecuta RF-6 en cada integración)

1. `git merge develop` en la rama, sin conflictos o con conflictos resueltos sin operaciones destructivas.
2. `npm run lint`, `npm run typecheck`, `npx vitest run --maxWorkers=4` **tres veces** (por las pruebas intermitentes conocidas) y `npm run build`.
3. Pruebas nuevas de la tarea en verde y ningún archivo de prueba existente desactivado ni debilitado.
4. Push de la rama, con CI y Security en verde en GitHub.
5. Capturas responsive con el arnés de fixtures y CDP en tiempo real, a 320, 375, 768, 1024, 1280 y 1440 px, sobre las vistas que toca la tarea. Las capturas quedan fuera del repositorio, en `~/Respaldos/.../arnes-visual/rf-n/`.
6. Reconstruir **solo** nginx de `:8000` desde el worktree (respaldo `sgt-siaaf-nginx:pre-rf-n`) y comprobar que el backend y la base de datos conservan su ID de contenedor y su `StartedAt`.
7. Revisión manual del responsable en `:8000`.
8. **Autorización expresa** para esa rama.
9. `git merge --no-ff` en `develop`, push y CI y Security en verde sobre el merge.
10. Limpieza de la rama según la regla 7, solo si se cumplen todas sus condiciones.

### 0.4 Restricciones

- No se tocan `backend/` ni `openapi.yaml`, no se añaden dependencias, no se inventan endpoints y no se toca FE-T1213.
- Las animaciones usan solo CSS y la Web Animations API nativa.
- Las comprobaciones de contraste son pruebas de Vitest con lógica propia, sin bibliotecas nuevas.
- No se elimina ninguna funcionalidad visible.

### 0.5 Propietarios de los archivos compartidos

| Archivo | Fase 1 | Fase 2 | Fase 3 |
|---|---|---|---|
| `styles/tokens.css`, `glass.css`, `siaaf-modern.css` | **RF-1** | solo lectura | solo lectura |
| `styles/a11y.css` | RF-1 (tokens de modos) | **RF-3** (INC-24) | RF-4 (si hace falta para el foco) |
| `styles/motion.css` (nuevo) | — | **RF-2** | solo lectura |
| `components/layout/AppShell.tsx` | — | **RF-2** (Suspense del `<main>`) | **RF-4** (`inert`, foco de ruta); RF-5 **no** lo toca |
| `AppShell.module.css` | RF-1 (colores) | RF-3 (si hace falta) | RF-4 |
| `ui/Modal.*` | RF-1 (glass y color) | RF-3 (diseño móvil) | RF-4 (revisión de foco) |
| `feedback/ToastProvider.*` | RF-1 (CSS) | — | **RF-4** (regiones vivas) |
| `ui/FileUpload.*` | RF-1 (color) | **RF-2** (quitar y animación, anuncio) | RF-4 (asociación de la etiqueta) |
| `ui/DataList.*` | RF-1 (tonos) | **RF-3** (diseño, «Más datos») y RF-2 solo crea `SkeletonDataList` en otro archivo | — |
| `NotificacionesCard.tsx` / `.module.css` | — | RF-2 (`.tsx`) / RF-3 (`.module.css`) | — |
| `features/asistente/*.module.css` | RF-1 (glass) | **RF-2** (animación y sus breakpoints); RF-3 no lo toca | — |
| `features/accesibilidad/preferencias.ts`, `PanelAccesibilidad.tsx` | — | **RF-2** (preferencia «Reducir animaciones») | **RF-5** (preferencia «Atajos de una tecla») |
| `layout/StudentLayout.tsx`, `AppLayout.tsx` | RF-1 (quitar los estados de siaaf-modern si hace falta) | — | **RF-5** (búsqueda en `topbarSlot`) |
| `layout/MenuPerfil.*` | RF-1 (glass) | — | **RF-5** (opción «Atajos de teclado») |
| `features/auth/components/AuthLayout.*`, `LandingPage.*` | RF-1 (colores) | **RF-3** (INC-24) | **RF-5** (SkipLink y `#main-content`); RF-4 (título y foco, coordinado con RF-5) |
| las 19 vistas (`*Page.tsx`) | — | RF-2 (sus skeletons) | **RF-4** (`useTituloPagina`) |

RF-4 y RF-5 trabajan en paralelo. **RF-4 se integra primero**, y RF-5 incorpora `develop` y resuelve las fusiones antes de su propia integración.

---

## RF-6a — Inicio: plan, AX-F y DEC-17 (integrador central)

Va **antes de RF-1**, para que el plan y la constancia DK-010 queden en `develop` desde el principio (es el mismo patrón que se usó con AX-F).

**Tareas:**

1. Copiar el plan al repositorio: `docs/frontend/PLAN_REFACTORIZACION_RF_DK010.md`, con la auditoría como anexo y la correspondencia tarea ↔ integrante ↔ rama.
2. **AX-F.** Los commits `429689e` y `51459a5` (autor 7777-C) solo contienen documentación y se fusionan con `develop` sin conflictos (comprobado con `git merge-tree`). Se integran fusionando `test/ax-f-integracion-regresion` en la rama RF-6a con `--no-ff`, conservando sus autores. Después se corrige en commits nuevos lo que haya quedado desfasado: el PLAN de AX y REGRESSION_TESTS no reflejan el cierre de INC-23 (`6c9e12f`).
3. **DEC-17 duplicada** (en `sgt-siaaf/specs/003-frontend-titulacion/clarify.md`; resolución aprobada el 2026-12-03):
   - La línea 57 recoge la decisión del perfil académico y la carrera (2026-11-22). Está citada en 1 bitácora.
   - La línea 60 recoge la página 401 `/sesion-expirada` (2026-11-24). Está citada en `router.tsx` (2 comentarios), `sessionExpiry.ts`, `router.auth-expiry.test.tsx`, `ERROR_PAGES.md`, `DOCUMENT_TRACEABILITY.md`, `CLAUDE.md` y 2 bitácoras.
   - **Resolución:** sufijos sin renumerar el resto. **DEC-17A** = carrera y **DEC-17B** = página 401, con una nota en `clarify.md` que explique la duplicación y su corrección.
   - Se actualizan las referencias **vivas** (`clarify`, `ERROR_PAGES`, `DOCUMENT_TRACEABILITY`, `CLAUDE.md` y los comentarios y nombres de prueba del frontend) a 17A o 17B según corresponda.
   - Las bitácoras de sesión, que son registros históricos, **no se reescriben**: la nota de `clarify` indica cómo interpretar ahí la «DEC-17».
   - DEC-18 conserva su número. Las decisiones de esta fase se registran como **DEC-19**: paleta unificada, trituración solo al quitar el PDF y modalidad RF.
4. Bitácora de sesión `SIAAF-KNOWLEDGE/09-SESSION-LOGS/2026/2026-12-03-fase-rf.md` y actualización de `CURRENT_STATE` según KNOWLEDGE_MAINTENANCE.

**Aceptación:**

- `git grep -P 'DEC-17(?![AB])'` solo devuelve los registros históricos (bitácoras y la tabla de commits de `PLAN_ERRORES_DK010.md`) y las menciones a la propia duplicación (nota de `clarify.md`, DOCUMENT_TRACEABILITY, este plan y la auditoría).
- Las pruebas que cambian de nombre siguen en verde.
- AX-F queda **integrada pero no cerrada**: se cierra en RF-6b, cuando INC-24 se haya resuelto en RF-3 y se hayan verificado los criterios de AX-A…AX-D.

---

## RF-1 — Color semántico, contraste y Liquid Glass · JJOC3S

**Objetivo:** cada estado (éxito, error, advertencia, información y neutral) tiene la misma tríada de fondo, borde y texto en toda la aplicación, incluido el ADMIN. Todos los pares cumplen AA y el glass es coherente.

**Archivos:**

- **Tokens:** `styles/tokens.css`, `styles/siaaf-modern.css`, `styles/a11y.css` (tokens de alto contraste y fondo claro) y `styles/glass.css`.
- **Componentes:** CSS de `ui/Alert`, `Badge`, `Button`, `Input`, `Checkbox`, `Modal`, `ConfirmDialog`, `DataList` (tonos), `UrgencyIndicator`, `KpiCard`, `HeroPanel`, `Card`, `ActionCard`, `Timeline`, `FileUpload` (color) y `feedback/ToastProvider`.
- **Shell y vistas:** `layout/AppShell`, `MenuPerfil` y `BotonContraerMenu`; `bandeja/admin/AdminSearch` y `AdminDashboard`; `asistente/AsistenteFlotante` (solo la capa glass); `errors/ErrorView` y `ErrorPage`; `landing/LandingPage`.
- **Migración de alias** en los 15 módulos de C-03 (`dashboard/SeguimientoTramite`, `Secciones`, `StudentPages`, `StudentDashboardPage`, `AccesosRapidos`, `ExpedientesCard`; `cuenta/PerfilFuncionarioPage`; `auth/components/authForm`, `PasswordField`, `AuthLayout`; `ui/Table`, `FileUpload`, `Checkbox`; `solicitud/NuevaSolicitudPage`; `layout/DemoBanner`).
- **Pruebas:** `styles/contraste.test.ts` (nuevo) y `styles/TokensShowcase.test.tsx`.
- **Documentación:** `docs/frontend/DESIGN_SYSTEM.md` (tabla de contraste y tríadas).

**Trabajo:**

1. **Tríada por estado (C-01):**
   - `--color-{success,danger,warning,info,neutral}-{bg-soft,bg,border,text,solid}`. Se añaden `-border` (los cinco estados) y `--color-info-bg-soft`.
   - Uso fijado: el contenedor (Alert, Toast, fila destacada) va con `bg-soft`, `border` y `text`. El chip (Badge) va con `bg`, `border` y `text`. El acento (barra lateral, icono) va con `solid`.
   - Criterio de `-border`: ≥3:1 frente a `--color-surface` y `--color-bg-main` (SC 1.4.11).
2. **Paleta unificada en el ADMIN (C-02):** se retiran de `siaaf-modern.css` las 22 redefiniciones de estado. El ADMIN conserva su marca, primario, superficies, sidebar y elevación, pero los estados heredan la tríada global. Se recalcula el contraste del primario del ADMIN sobre las superficies y los estados.
3. **`--color-border-control` (C-05):** oscurecerlo hasta ≥3:1 sobre blanco, `bg-main`, `bg-ice` y la superficie glass compuesta.
4. **Estados interactivos:** normal, hover, focus-visible, active y disabled de Button (las 4 variantes), Input, Select, Textarea, Checkbox, NavLink, iconButton y los elementos de MenuPerfil. Se verifica en los modos normal, alto contraste, fondo claro, `forced-colors` y en el ADMIN. Disabled queda exento del SC 1.4.3, pero se documenta y se mantiene distinguible.
5. **Liquid Glass (C-06):** Modal, ConfirmDialog, el diálogo Ctrl+K, los toasts, MenuPerfil, el panel del asistente y ErrorView pasan a usar `.glass-floating` o `.glass-panel` (o sus tokens) en lugar de `backdrop-filter` propio. Se conservan las alternativas opacas (`@supports`, `prefers-reduced-transparency`, alto contraste, fondo claro) y la regla de no usar desenfoque en listas, tablas ni formularios. En móvil y equipos de poca potencia, el desenfoque queda limitado a `--glass-blur-sm`.
6. **C-03 y C-04:** migrar los alias heredados y los colores literales a tokens semánticos. Se eliminan los alias que queden sin uso; los que todavía se usen se mantienen y se documentan.
7. **Contraste automatizado:** `contraste.test.ts` lee `tokens.css`, `siaaf-modern.css` y `a11y.css` y comprueba la tabla de pares (texto ≥4,5:1, texto grande y elementos no textuales ≥3:1) en cada modo. Las superficies glass se componen con alfa sobre el fondo real.

**Aceptación:**

- [ ] Existen las cinco tríadas y Alert, Badge, Toast, DataList y UrgencyIndicator las usan sin valores propios.
- [ ] El ADMIN y los demás roles muestran el mismo estado con los mismos colores (captura comparativa).
- [ ] `contraste.test.ts` en verde, con todos los pares de texto ≥4,5:1 y los no textuales ≥3:1, incluidos el ADMIN, el alto contraste y el fondo claro.
- [ ] Todos los elementos flotantes usan la capa glass común, con su alternativa opaca verificada mediante emulación de `prefers-reduced-transparency`.
- [ ] Cero colores literales fuera de `styles/` (salvo los degradados decorativos documentados) y cero alias heredados en uso.
- [ ] Ningún estado depende solo del color: el icono o el texto se mantienen.
- [ ] Puerta común (§0.3).

**Verificaciones específicas:** capturas de Alert, Badge y Toast en los 5 estados × 4 modos de color × (estudiante, funcionario, ADMIN), y prueba con `forced-colors` mediante la emulación de CDP.

**Commits previstos (autor JJOC3S):**

- `feat(ui): tríada semántica de estados y paleta unificada (RF-1)`
- `style(ui): Liquid Glass coherente en elementos flotantes (RF-1)`
- `refactor(styles): migración de alias heredados y colores literales (RF-1)`
- `test(styles): verificación automatizada de contraste WCAG 2.2 AA (RF-1)`

---

## RF-2 — Skeletons y microanimaciones · Dan1el17

**Objetivo:** las cargas tienen la forma de su contenido final, las acciones reales dan una respuesta visual breve, y cualquier movimiento se puede reducir.

**Archivos:**

- **Nuevos:**
  - `ui/skeletons/` con `SkeletonDataList`, `SkeletonExpediente`, `SkeletonKpis`, `SkeletonFormulario`, `SkeletonPanelDatos` y `SkeletonListaAvisos`, más sus pruebas.
  - `styles/motion.css`, con keyframes y duraciones únicas y la regla `html[data-a11y-movimiento='reducido']`.
  - `lib/useMovimientoReducido.ts`.
- **Modificados:**
  - `ui/Skeleton.tsx` y `.module.css`, `ui/Spinner.module.css`, `ui/Button.tsx` y `.module.css` (estado de éxito tras la respuesta real), `ui/FileUpload.tsx` y `.module.css`, `ui/StatusBadge.tsx`.
  - `ui/UrgencyIndicator.tsx`, que pasa a usar `useMovimientoReducido`.
  - `app/router.tsx` (fallback público) y `layout/AppShell.tsx` (Suspense del `<main>`).
  - `dashboard/NotificacionesCard.tsx`, `PerfilPage.tsx` y `StudentDashboardPage.tsx`; `bandeja/BandejaPage.tsx`, `DetalleFuncionarioPage.tsx`, `PanelesInicio.tsx` y `admin/AdminDashboard.tsx`; `admin/AdminSearchDialog.tsx`.
  - `expediente/ExpedientePage.tsx` y `ChecklistSection.tsx`; `peticiones/PeticionesPage.tsx`, `SeguimientoPeticionPage.tsx` y `CargarDocumentoDialog.tsx`; `bandeja/ResolucionesSection.tsx`; `solicitud/NuevaSolicitudPage.tsx`.
  - `asistente/AsistenteFlotante.module.css`.
  - `accesibilidad/preferencias.ts`, `AccesibilidadContext.tsx` y `PanelAccesibilidad.tsx`.

**Trabajo:**

1. **Suspense dentro del shell (L-01):** `<Suspense fallback={<SkeletonPagina/>}>` alrededor del `<Outlet/>` del `<main>`. El sidebar y la barra superior ya no desaparecen al cargar una vista diferida. El fallback global se queda solo para las vistas públicas, con una tarjeta mínima con estilo en lugar del texto plano.
2. **Skeletons estructurales (L-02, L-03, L-04):** cada vista usa el skeleton que reproduce su estructura real:

   | Vista o componente | Skeleton |
   |---|---|
   | Bandeja, Peticiones y la búsqueda del ADMIN | `SkeletonDataList` |
   | Expediente y DetalleFuncionario | `SkeletonExpediente` (cabecera, línea de tiempo y secciones) |
   | AdminDashboard y PanelesInicio | `SkeletonKpis` |
   | Perfil y PerfilAcademicoResumen | `SkeletonPanelDatos` (pares `dt`/`dd`) |
   | NotificacionesCard y PanelesInicio | `SkeletonListaAvisos` |
   | NuevaSolicitud | `SkeletonFormulario` |
   | ChecklistSection | filas de requisito |

   - Cada skeleton tiene **un único** `role="status"` con su etiqueta y bloques `aria-hidden`.
   - Los spinners **se mantienen** en el QR del MFA, la comprobación del enlace de restablecimiento y los botones con `loading`, porque son operaciones puntuales.
   - `Table` (sin uso) no se toca.
3. **Quitar el PDF elegido, con trituración (M-01, DEC-19):**
   - FileUpload añade el botón «Quitar archivo» junto al archivo elegido y la prop `onFileRemoved`. Los tres consumidores (CargarDocumentoDialog, ResolucionesSection y ChecklistSection) limpian su estado y deshabilitan el envío.
   - El estado se limpia **en el acto**. La animación (unas 8 tiras con `clip-path` que caen y se desvanecen, ≤400 ms) se dibuja sobre una copia visual `aria-hidden`, así que no retrasa ni bloquea nada.
   - Un `role="status"` anuncia «Se quitó el archivo «x.pdf». Puede elegir otro.» y el foco vuelve al botón «Seleccionar archivo».
   - Con movimiento reducido no hay animación, solo el anuncio.
   - No se presenta como eliminación en el servidor.
4. **Microanimaciones de acciones reales (M-02):**
   - Entrada del archivo adjuntado (opacidad y escala, 150 ms).
   - Botón con check de éxito durante unos 800 ms **después** del `onSuccess` real de la mutación (enviar la solicitud, verificar u observar un requisito, solicitar o cargar en peticiones, informe o declaratoria). Nunca de forma optimista.
   - Transición breve del StatusBadge cuando cambia el valor real tras la invalidación.
   - Expansión de paneles con `grid-template-rows`, donde ya haya paneles expandibles.
   - Todas usan los tokens `--duration-*` y `--ease-*` y ninguna supera los 400 ms.
5. **Unificar las animaciones (M-03):** los keyframes duplicados (`spin`, `aparecer` y los fade-in locales) se trasladan a `motion.css`.
6. **Movimiento controlable (M-04):**
   - La mascota del asistente repite el salto como máximo 3 veces y se queda quieta.
   - Nueva preferencia «Reducir animaciones» (`reducirMovimiento`, con subida de versión del esquema y migración de las preferencias guardadas) en el panel de accesibilidad. Aplica el mismo efecto que `prefers-reduced-motion` desde `motion.css`.
   - `useMovimientoReducido()` combina la preferencia del sistema y la de la aplicación.
   - Los breakpoints del asistente quedan como una excepción documentada que gestiona RF-2.

**Aceptación:**

- [ ] Ninguna navegación interna hace desaparecer el shell (prueba con una ruta diferida suspendida: el sidebar sigue montado).
- [ ] Cada vista con contenido predecible usa su skeleton estructural, sin spinners en listas ni paneles. Cada skeleton tiene una sola región `status` (prueba de axe y conteo de `role=status`).
- [ ] Quitar el PDF limpia el estado al instante: la prueba comprueba que el envío se deshabilita sin esperar a la animación, que el anuncio se emite y que el foco vuelve al botón.
- [ ] Las microanimaciones solo se disparan con respuestas reales del backend (las pruebas con MSW fuerzan un error y comprueban que no aparece el check).
- [ ] Con `prefers-reduced-motion` o la preferencia de la aplicación, cero animaciones (prueba de `getComputedStyle` y `matchMedia` simulado).
- [ ] Ninguna animación en bucle infinito salvo los indicadores de carga, que solo existen mientras dura la operación (cumple el SC 2.2.2).
- [ ] Puerta común.

**Verificaciones específicas:**

- Grabación CDP de quitar el PDF con y sin movimiento reducido.
- Medida del CLS con la Performance API al terminar la carga de Bandeja y Expediente, antes y después del cambio.
- Lighthouse en local, solo como dato orientativo.

**Commits previstos (autor Dan1el17):**

- `feat(ui): skeletons estructurales y carga dentro del shell (RF-2)`
- `feat(ui): quitar el PDF elegido con animación de trituración (RF-2)`
- `feat(ui): microanimaciones de confirmación y movimiento centralizado (RF-2)`
- `feat(a11y): preferencia «Reducir animaciones» y salto limitado de la mascota (RF-2)`

---

## RF-3 — Responsive y adaptación móvil · 7777-C

**Objetivo:** las 19 vistas funcionan entre 320 y 1440 px y con zoom al 200 %, sin desbordamientos, sin texto cortado y con objetivos táctiles de tamaño adecuado.

**Archivos:**

- `ui/DataList.tsx` y `.module.css`.
- `ui/Modal.module.css` y `ui/ConfirmDialog.module.css` (diseño móvil).
- `dashboard/SeguimientoTramite.module.css`, `NotificacionesCard.module.css`, `Secciones.module.css` y `StudentDashboardPage.module.css`.
- `peticiones/SeguimientoPeticionPage.module.css` y `PeticionesTabla.module.css`.
- `ui/KpiCard.module.css`, `KpiGrid.module.css`, `Pagination.module.css` y `Breadcrumbs.module.css`.
- `landing/LandingPage.module.css`; `auth/components/authForm.module.css` y `AuthLayout.module.css`.
- `bandeja/BandejaFilters.module.css`; `expediente/ExpedienteHeader.module.css` y `ChecklistSection.module.css`; `solicitud/NuevaSolicitudPage.module.css`.
- `styles/a11y.css` (INC-24) y `styles/tokens.css` (solo el comentario de breakpoints, coordinado con RF-1 ya integrado).
- Pruebas: `DataList.test.tsx` y las pruebas de las vistas afectadas.

**Trabajo:**

1. **Auditoría visual completa (R-06):** 19 vistas × 6 anchos (320, 375, 768, 1024, 1280 y 1440), más 667×375 en horizontal y zoom de texto 1,6 (preferencia de accesibilidad). Se registran los defectos en una matriz.
2. **DataList (R-02):** en ≤640 px los campos `secondary` pasan a un `<details>` nativo «Más datos» en lugar de `display:none`. En escritorio se mantienen las columnas comparativas. Cada dato conserva su etiqueta (`dt`).
3. **Diálogos en móvil:** en ≤480 px el Modal ocupa el ancho completo y sube desde abajo, con `max-height: 100dvh`, scroll interno y acciones fijas visibles. Los formularios dentro de un diálogo no quedan tapados por el teclado virtual (`dvh` e `interactive-widget`, si lo admite el navegador).
4. **Vistas sin breakpoints (R-04):** SeguimientoTramite, SeguimientoPeticion, KpiCard y NotificacionesCard se adaptan con Grid y Flex.
5. **Breakpoints (R-03):**
   - Se normalizan a 480, 768, 1024 y 1280. Landing pasa de 1145 a 1280 o 1024, DataList de 640 a 768 o 480 si la matriz lo permite, y authForm de 360/560 a 480.
   - Las excepciones con causa visual comprobada se documentan.
   - El asistente no se toca (es de RF-2).
6. **INC-24 (R-05):** las vistas públicas (AuthLayout, Landing y ErrorPage) reservan el espacio de los botones flotantes (`--fab-clearance`), igual que `#main-content` en ≤1024 px.
7. **Objetivos táctiles:** todos los controles ≥24×24 px (SC 2.5.8, AA) y las acciones principales ≥44 px con puntero táctil. Se revisan los botones de icono, la paginación, las acciones de DataList, los enlaces de Breadcrumbs y los Checkbox.
8. **Scroll horizontal localizado:** solo en contenidos realmente bidimensionales. Si aparece alguno, va en una región `tabIndex=0` con nombre, siguiendo el patrón actual.
9. **Menú hamburguesa:** se mantiene el actual (≤1024 px) y se revisa su CSS en móvil. El foco y `inert` son de RF-4.

**Aceptación:**

- [ ] Matriz de 19 vistas × 7 viewports sin desbordamiento horizontal del documento: `document.documentElement.scrollWidth <= innerWidth`, medido por CDP (SC 1.4.10 a 320 px).
- [ ] Sin texto cortado ni solapes, y los botones flotantes no tapan contenido en ninguna vista (INC-24 cerrada con capturas).
- [ ] Los campos secundarios de DataList son accesibles en móvil (prueba: el `<details>` existe y contiene los `dt`/`dd`).
- [ ] Los diálogos se pueden usar a 320×568, con las acciones visibles.
- [ ] Ningún objetivo mide menos de 24×24 px (script CDP que mide los `getBoundingClientRect` de los elementos interactivos).
- [ ] Zoom de texto 1,6 sin pérdida de contenido ni funcionalidad (SC 1.4.4).
- [ ] Puerta común.

**Commits previstos (autor 7777-C):**

- `feat(responsive): DataList con datos secundarios desplegables en móvil (RF-3)`
- `feat(responsive): diálogos y formularios adaptados a pantallas pequeñas (RF-3)`
- `fix(responsive): vistas de seguimiento, KPI y breakpoints normalizados (RF-3)`
- `fix(responsive): reserva de los botones flotantes en vistas públicas (INC-24, RF-3)`

---

## RF-4 — Accesibilidad WCAG 2.2 · R0yalCode

**Objetivo:** corregir las barreras de los niveles A y AA detectadas y dejar evidencia automatizada y manual.

**Archivos:**

- **Nuevos:** `lib/useTituloPagina.ts` y `layout/AnunciadorRuta.tsx` (con `useFocoAlNavegar`), más sus pruebas.
- **Modificados:**
  - `layout/AppShell.tsx` y `.module.css`; `feedback/ToastProvider.tsx`; `ui/FileUpload.tsx` (asociación de la etiqueta).
  - CSS de `Input`, `Modal`, `AdminSearch`, `PanelAccesibilidad`, `ErrorView` y `ErrorPage` (foco con `outline` transparente).
  - Las 19 vistas (una línea de `useTituloPagina` cada una); `app/App.tsx` o `router.tsx` para montar el anunciador.
  - `ui/Radio.tsx` (`aria-invalid`).
- **Pruebas nuevas:** `ForgotPasswordPage`, `ResetPasswordPage`, `MfaResetRequestPage`, `MfaResetConfirmPage`, `PerfilPage` y `NotificacionesPage`, con pruebas funcionales y de axe.
- **Documentación:** `docs/frontend/ACCESIBILIDAD_WCAG22.md` (nuevo), con la matriz de criterios y la evidencia.

**Trabajo:**

1. **A-01:** cada vista fija «<Vista> · SGT-SIAAF — UNL». En el expediente se incluye el número real cuando ya se cargó. Las vistas de error usan su código.
2. **A-02:** al cambiar el `pathname` (no en la primera carga ni cuando solo cambia la query), el foco pasa al `h1` de la vista (`tabIndex=-1`) o, si no lo hay, a `#main-content`, y una región `polite` anuncia «Página cargada: <título>». Aplica también a las vistas públicas.
3. **A-03:** con el panel lateral abierto en ≤1024 px, la columna de contenido y la barra superior llevan `inert` (nativo). Escape y el fondo oscurecido siguen cerrándolo, y el foco vuelve al botón del menú.
4. **A-04:** el ToastProvider monta dos regiones persistentes (`polite` y `assertive`) desde el inicio y solo inserta en ellas el texto. Las tarjetas visuales se mantienen.
5. **A-05:** `outline: 2px solid transparent` junto a la sombra de foco en los 6 componentes, para que el foco se vea en `forced-colors`.
6. **A-06:** el botón de FileUpload recibe su nombre accesible desde la etiqueta y la pista. La región de estado la crea RF-2; RF-4 solo la audita.
7. **Revisión semántica de las 19 vistas:**
   - Un solo `h1` y jerarquía sin saltos; landmarks (`header`, `nav`, `main` y `aside` con nombre).
   - Botones nativos para acciones y enlaces para navegar.
   - Mensajes de error comprensibles y asociados a su campo; al enviar con errores, el foco va al primer campo inválido (SC 3.3.1 y 3.3.3).
   - `autocomplete` en los campos de identidad (SC 1.3.5).
   - Foco no oculto por la barra fija ni por los botones flotantes (SC 2.4.11, nuevo en 2.2). Los botones flotantes los gestiona RF-3; aquí se verifica.
   - Arrastrar archivos tiene alternativa sin arrastre (el botón ya existe; SC 2.5.7).
   - Ayuda coherente (SC 3.2.6): asistente y accesibilidad en la misma posición.
   - Autenticación accesible (SC 3.3.8): se permite pegar el código MFA y se admiten gestores de contraseñas.
8. **A-08, protocolo manual:**
   - Recorrido completo solo con teclado en cada vista, registrado por CDP con capturas del foco.
   - Lector de pantalla: **Orca + Firefox** en este equipo (Linux).
   - NVDA (Windows) y VoiceOver (macOS/iOS) **solo puede ejecutarlos una persona** con esos sistemas. Quedan como pendientes declarados si no se hacen y **no se declara la conformidad total** sin ellos.
9. **A-10:** se deja constancia de que no hay contenido audiovisual, así que los SC 1.2.x no aplican.

**Aceptación:**

- [ ] Las 19 rutas tienen un título único (la prueba recorre el router).
- [ ] Al navegar, el foco llega al `h1` y se anuncia el título (pruebas de AppShell y de las vistas públicas).
- [ ] Con el panel lateral abierto, Tab no alcanza el contenido de detrás (prueba con `inert`).
- [ ] Los toasts se anuncian por regiones persistentes (prueba: la región existe antes del primer toast).
- [ ] El foco es visible en `forced-colors` en los 6 componentes (captura con emulación).
- [ ] Las 6 vistas sin pruebas tienen pruebas funcionales y de axe en verde, y axe pasa en las 19 vistas.
- [ ] `ACCESIBILIDAD_WCAG22.md` cubre los criterios A y AA con estado (cumple, no aplica o pendiente) y evidencia real, incluido el resultado de Orca y los pendientes de NVDA y VoiceOver.
- [ ] Puerta común.

**Commits previstos (autor R0yalCode):**

- `fix(a11y): título de página y foco al navegar entre vistas (RF-4)`
- `fix(a11y): panel lateral modal con inert y regiones vivas persistentes (RF-4)`
- `fix(a11y): foco visible en colores forzados y nombre accesible de FileUpload (RF-4)`
- `test(a11y): pruebas y axe de las vistas de recuperación, perfil y notificaciones (RF-4)`
- `docs(a11y): matriz WCAG 2.2 AA con evidencia (RF-4)`

---

## RF-5 — Navegación y atajos de teclado · JuanCalopinoo

**Objetivo:** todo el sistema se puede usar sin ratón, todos los roles tienen búsqueda rápida y los atajos se pueden descubrir y desactivar.

**Archivos:**

- **Nuevos:**
  - `features/busqueda/PaletaBusqueda.tsx`, `PaletaBusquedaDialog.tsx` y `.module.css`. Se trasladan desde `bandeja/admin/AdminSearch*`, que se reexporta o adapta para que el ADMIN no pierda nada.
  - `features/teclado/useAtajosTeclado.ts`, `atajos.ts` (registro único) y `AyudaAtajosDialog.tsx`, más sus pruebas.
- **Modificados:**
  - `layout/StudentLayout.tsx` y `AppLayout.tsx` (paleta y atajos mediante `topbarSlot`, sin tocar `AppShell.tsx`).
  - `layout/MenuPerfil.tsx` (opción «Atajos de teclado»).
  - `accesibilidad/preferencias.ts` y `PanelAccesibilidad.tsx` (preferencia «Atajos de una tecla»).
  - `bandeja/BandejaFilters.tsx` (`/` enfoca el filtro).
  - `auth/components/AuthLayout.tsx` y `landing/LandingPage.tsx` (SkipLink y `id="main-content"`; Landing usa hoy `id="contenido"`).
  - Los manejadores de Escape de `AppShell`, `PanelAccesibilidad`, `AsistenteFlotante`, `BotonContraerMenu` y `Modal`: solo la parte de Escape y coordinada con RF-4, que ya estará integrado.

**Trabajo:**

1. **Búsqueda para todos los roles (K-01):**
   - Ctrl/Cmd + K abre la paleta en todos los portales.
   - Fuentes **reales y autorizadas**: los elementos de navegación del rol (los que ya recibe el layout) y, para los roles operativos, los expedientes de la bandeja ya consultada. Para el estudiante, su trámite desde la consulta que ya existe.
   - No hay endpoints nuevos (BE-09).
   - Navegación con flechas, Enter y Escape (como hoy), con patrón combobox y listbox con `aria-activedescendant`.
2. **Gestor de atajos:**
   - Registro único con la combinación, la descripción, el ámbito (global o vista) y si es de una sola tecla.
   - Se ignora mientras se escribe en `input`, `textarea`, `select` o `contenteditable`, con `isComposing` y con `repeat`.
   - Los atajos globales no se disparan con un diálogo modal abierto.
3. **Atajos propuestos (todos evitan combinaciones reservadas):**

   | Combinación | Acción |
   |---|---|
   | Ctrl/Cmd + K | búsqueda |
   | `?` | ayuda de atajos (una tecla) |
   | `/` | enfocar el filtro en la bandeja (una tecla) |
   | Escape | cerrar la capa superior |

   - **Ctrl + F no se sobrescribe** (búsqueda nativa del navegador).
   - Se evitan Ctrl/Cmd + N, T, W, L, D, P, S, R, Ctrl + Shift + *, Alt + flechas y las teclas F.
   - `aria-keyshortcuts` va en cada control asociado.
4. **Ayuda (K-02):** diálogo «Atajos de teclado», accesible con `?`, desde el menú de usuario y desde el pie de la paleta. Incluye también las teclas estándar (Tab, Mayús + Tab, Enter, Espacio, Escape y flechas en los menús).
5. **SC 2.1.4 (K-03):** la preferencia «Atajos de una tecla» viene activada por defecto y se puede desactivar en el panel de accesibilidad. Desactivada, `?` y `/` no hacen nada y la ayuda lo indica.
6. **Escape en capas apiladas:** Escape cierra **solo** la capa superior (Modal > paleta > menú > panel > panel lateral). Hoy hay 6 escuchas de Escape en `document` sin coordinación. Se corrige con una comprobación de la capa superior, sin dependencias.
7. **SkipLink (K-05):** el enlace «Saltar al contenido» y `#main-content` también en las vistas públicas.
8. **Recorrido de teclado:** sin trampas de foco (SC 2.1.2), orden de foco lógico y todos los controles se activan con Enter o Espacio. Las pestañas (`role=tab`) no existen hoy y no se crean.

**Aceptación:**

- [ ] Ctrl+K funciona en los portales del estudiante, el funcionario y el ADMIN, y solo muestra destinos y datos a los que el rol ya tiene acceso (prueba por rol con MSW).
- [ ] La paleta del ADMIN conserva todo lo que hace hoy (sus pruebas actuales siguen en verde).
- [ ] Ningún atajo se dispara mientras se escribe ni con IME (pruebas con `input`, `textarea` y `isComposing`).
- [ ] Con «Atajos de una tecla» desactivado, `?` y `/` no tienen efecto (prueba).
- [ ] La ayuda es accesible por los tres caminos y axe pasa.
- [ ] Escape con dos capas abiertas cierra solo la superior (prueba con el Modal sobre el panel lateral y con la paleta).
- [ ] El SkipLink funciona en el login, la landing y las páginas de error.
- [ ] Recorrido CDP solo con teclado por las tareas principales de cada rol, documentado.
- [ ] Puerta común.

**Commits previstos (autor JuanCalopinoo):**

- `feat(teclado): búsqueda Ctrl+K para todos los roles (RF-5)`
- `feat(teclado): gestor de atajos, ayuda y preferencia de atajos de una tecla (RF-5)`
- `fix(teclado): Escape por capas y salto al contenido en vistas públicas (RF-5)`

---

## RF-6b — Integración, QA y cierre (integrador central)

**Trabajo:**

1. Aplicar la puerta común (§0.3) en cada integración, en el orden: RF-1 → RF-2 y RF-3 → RF-4 → RF-5.
2. Resolver los conflictos según la tabla de propietarios, con commits de merge que describan la resolución.
3. **Regresión final sobre `develop`:**
   - Suite completa ×3 y build.
   - Matriz responsive completa (19 vistas × 7 viewports).
   - Axe en las 19 vistas.
   - Recorridos de teclado por rol.
   - Prueba con Orca.
   - Contraste automatizado.
   - CI y Security.
4. **Unificación de errores (Q-02):** se evalúa si migrar `ErrorState` a `ErrorView` conservando el reintento real. Si cambia el comportamiento, no se hace en esta fase y queda registrado.
5. **Código sin uso (Q-01):** auditoría **individual** de `ExpedientesCard`, `AccesosRapidos`, `Table` y `Radio`:
   - referencias e importaciones en producción y en pruebas;
   - dependencias (estilos, `lib/storage`, tipos);
   - antecedentes en Git (commit de origen, tarea de `tasks.md` y, en su caso, el commit que dejó de usarlo; AccesosRapidos dejó de montarse en EST-2 `83cdaef`).

   Resultado por componente: conservar o eliminar, con su justificación. **Solo se elimina** si se demuestra que es seguro (sin referencias, sin funcionalidad visible, pruebas en verde después) y necesario. La eliminación va en un commit propio y con autorización. AccesosRapidos **no se recupera**. También se revisa `recordVisitedExpediente`, que escribe en `localStorage` datos que ya no lee ninguna vista.
6. **ISO/IEC 40500 (Q-06):** confirmar en el catálogo ISO la edición equivalente a WCAG 2.2 (previsiblemente 2025) antes de citarla.
7. **Cierre de AX-F:**
   - Verificar los criterios de AX-A…AX-D frente a su PLAN.
   - INC-24 cerrada con evidencia de RF-3.
   - Alinear el PLAN y REGRESSION_TESTS con INC-23 y con la DEC-17A/B.
   - Documentar el cierre solo con todo comprobado.
8. **Documentación final:**
   - Informe `docs/frontend/INFORME_REFACTORIZACION_RF.md`: mejoras, evidencias, limitaciones y pendientes reales.
   - Actualizar `DESIGN_SYSTEM.md`, `REGRESSION_TESTS.md`, `CURRENT_STATE.md`, la bitácora y `CLAUDE.md` (estado actual).
   - Declaración de conformidad WCAG 2.2 AA **parcial o total según la evidencia**, nunca solo por las herramientas automáticas.
9. Preguntar si se fusiona `develop` con `main` y, solo si se autoriza, seguir el flujo de versionado COSMOS (pregunta aparte antes de etiquetar).

**Aceptación (condiciones 1–13 del encargo):** cada condición se vincula en el informe final a su evidencia (prueba, captura o ejecución de CI). Las que no se puedan demostrar quedan como pendientes, sin declararse cumplidas.

---

## Calendario de integración

```
RF-6a ─▶ RF-1 ─▶ RF-2 ─┐
                └▶ RF-3 ─┴▶ RF-4 ─▶ RF-5 ─▶ RF-6b
                  (paralelas)   (paralelas; RF-4 se integra primero)
```

Cada flecha es una integración en `develop` con su propia autorización expresa. `main` no se toca.
