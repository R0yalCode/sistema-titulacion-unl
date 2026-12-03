# Auditoría integral del frontend — SGT-SIAAF (fase RF)

- **Fecha:** 2026-12-03
- **Base auditada:** `develop` en `6c9e12f` (worktree limpio `../sgt-siaaf-integracion-develop`). La carpeta principal (`feat/dashboard-estudiante`) está 94 commits por detrás de `develop` y sus cambios locales son obsoletos (rescate del 2026-11-26), así que no se usó como referencia.
- **Alcance:** solo lectura. No se modificó ningún archivo del repositorio.
- **Línea base de calidad:** CI y Security en verde sobre `6c9e12f` (GitHub Actions, 2026-11-27). La ejecución local de lint, typecheck y pruebas no se hizo: el worktree no tiene `node_modules` y no se instalaron dependencias durante la auditoría.
- **Limitación:** la auditoría es estática (código, CSS y contraste calculado). La verificación visual responsive y la prueba con lector de pantalla quedan como tareas (RF-3, RF-4 y RF-6). El ingreso real exige MFA, así que se hará con el arnés de fixtures.

---

## 1. Inventario

### 1.1 Vistas (19 rutas, `app/router.tsx`)

| Ruta | Vista | Layout | Carga | Prueba axe |
|---|---|---|---|---|
| `/` | LandingPage | público | — | sí |
| `/login` | LoginPage (+ MfaSetupStep, MfaVerifyStep, RecoveryCodesStep) | AuthLayout | Spinner (QR) | sí |
| `/recuperar-contrasena` | ForgotPasswordPage | AuthLayout | — | **no hay prueba** |
| `/restablecer-contrasena` | ResetPasswordPage | AuthLayout | Spinner | **no hay prueba** |
| `/restablecer-2fa` | MfaResetRequestPage | AuthLayout | — | **no hay prueba** |
| `/restablecer-2fa/confirmar` | MfaResetConfirmPage | AuthLayout | — | **no hay prueba** |
| `/sesion-expirada` | SessionExpiredPage | ErrorPage | — | sí |
| `/estudiante` | StudentDashboardPage | StudentLayout | Skeleton propio | sí |
| `/estudiante/solicitud/nueva` | NuevaSolicitudPage | StudentLayout | Skeleton texto | sí |
| `/estudiante/notificaciones`, `/notificaciones` | NotificacionesPage | Student / App | **Spinner** | **no hay prueba** |
| `/estudiante/perfil` | PerfilPage | StudentLayout | **Spinner** | **no hay prueba** |
| `/perfil` | PerfilFuncionarioPage | AppLayout | — | sí |
| `/expedientes/:id` | ExpedientePage (+ Checklist, Peticiones, Observar) | según rol | Skeleton tarjeta | sí |
| `/expedientes/:id/peticiones` | PeticionesPage | según rol | Skeleton | sí |
| `/expedientes/:id/peticiones/:pid` | SeguimientoPeticionPage | según rol | Skeleton tarjeta | sí |
| `/bandeja` | BandejaPage / AdminDashboard (ADMIN) | AppLayout | Skeleton | sí |
| `/bandeja/:id` | DetalleFuncionarioPage (+ Resoluciones) | AppLayout | Skeleton tarjeta | sí |
| `/no-habilitado` | NoHabilitadoPage | AppLayout | — | sí |
| `*` | NotFoundPage | ErrorPage | — | sí |

### 1.2 Componentes compartidos

- **UI Kit (`components/ui`, 40 componentes):** Button, Input, Select, Textarea, Checkbox, Radio, FileUpload, Modal, ConfirmDialog, Alert, Badge, StatusBadge, Card, ActionCard, KpiCard, KpiGrid, HeroPanel, DataList, Table, Pagination, Breadcrumbs, Timeline, ProgressBar, BarChart, UrgencyIndicator, Skeleton, Spinner, EmptyState, ErrorState, ForbiddenState, NotFoundState e icons.
- **Shell (`components/layout`):** AppShell, AppLayout, StudentLayout, BotonContraerMenu, MenuPerfil, SkipLink, DemoBanner y useNombreVisible.
- **Errores (`components/errors`):** ErrorPage, ErrorView, QueryErrorView, classifyError, errorCatalog y useControlledRetry.
- **Feedback:** ToastProvider y ErrorBoundary.
- **Capas globales:** PanelAccesibilidad (AX-A), AsistenteFlotante (AX-D) y AdminSearch (Ctrl+K, solo ADMIN).
- **Estilos globales:** `tokens.css`, `global.css`, `glass.css`, `siaaf-modern.css` (paleta solo de ADMIN), `a11y.css` y `utilities.css`.

### 1.3 Código sin uso en producción

`features/dashboard/ExpedientesCard.tsx`, `features/dashboard/AccesosRapidos.tsx` y `components/ui/Radio.tsx` no tienen ningún importador. `components/ui/Table.tsx` solo lo usa `ExpedientesCard`, que también está sin uso.

### 1.4 Lo que ya funciona y debe conservarse

- Tokens semánticos con contraste AA verificado en los pares texto/fondo de estado: entre 5,69:1 y 7,92:1, recalculados en esta auditoría.
- `StatusBadge` es la fuente única de estados (`lib/estados.ts`) y siempre muestra icono y texto.
- Modal con trampa de foco, Escape y devolución del foco.
- Regla global de `prefers-reduced-motion`.
- Capa glass con alternativas `@supports`, `prefers-reduced-transparency` y `forced-colors`.
- DataList adaptable sin scroll horizontal.
- SkipLink y panel de accesibilidad (texto, fuente legible, contrastes, lectura en voz alta).
- Botones de 44 px con puntero táctil.
- Etiquetas de formulario con `htmlFor`, `aria-invalid` y `aria-describedby`.
- 52 de 68 archivos de prueba usan axe.

---

## 2. Problemas detectados

Prioridades: **P1** = barrera real o incumplimiento WCAG de nivel A/AA; **P2** = inconsistencia con impacto visible; **P3** = deuda o pulido.

### 2.1 Sistema de color y Liquid Glass (RF-1)

| ID | Problema | Ubicación | Impacto | Solución propuesta | Prio | Depende de |
|---|---|---|---|---|---|---|
| C-01 | Cada estado tiene `-bg`, `-text` y `-solid`, pero **no tiene token de borde**. Alert usa `-bg` como borde, con un contraste de 1,20:1 contra su fondo (invisible). Badge usa un borde transparente. `info` no tiene `-bg-soft`, por lo que Alert usa `primary-subtle`. | `styles/tokens.css`; `ui/Alert.module.css`; `ui/Badge.module.css`; `feedback/ToastProvider.module.css`; `ui/DataList.module.css` | El estado se distingue peor y cada componente resuelve el borde a su manera | Tríada `--color-{success,danger,warning,info,neutral}-{bg,border,text}` (más `-solid` para iconos y barras), con el borde a ≥3:1 frente al fondo de la página (SC 1.4.11). Aplicarla a Alert, Badge, Toast, DataList y UrgencyIndicator. | P1 | — |
| C-02 | El portal ADMIN usa otra paleta (`siaaf-modern.css`) que redefine todos los estados con otros tonos. | `styles/siaaf-modern.css`; `layout/AppLayout.tsx` | Un mismo estado («Observada») tiene un color distinto según el rol | **Decisión del responsable:** unificar con la paleta principal o mantener la variante con la misma tríada | P2 | C-01 |
| C-03 | Alias «heredados» de `tokens.css` en uso: unas 83 apariciones en 15 módulos (SeguimientoTramite 19, Secciones 19, StudentPages 7, PerfilFuncionario 7, Table, FileUpload, authForm…). | ver lista en `grep` de la auditoría | Deuda: los cambios de token no llegan de forma uniforme | Migrar a los tokens semánticos y eliminar los alias que dejen de usarse | P3 | C-01 |
| C-04 | Colores literales en módulos: AppShell 17, Landing 12, ErrorView 6, HeroPanel 4, Input 3, BotonContraerMenu 3… | idem | No responden a los modos de `a11y.css` (alto contraste, fondo claro) | Sustituirlos por tokens (`--glass-*`, `--color-*`) | P3 | C-01 |
| C-05 | `--color-border-control` (#8a94a3) da 3,07:1 sobre blanco y **2,80:1 sobre `--color-bg-main`**. | `styles/tokens.css` | Un campo sobre el fondo de la página incumple el SC 1.4.11 (3:1) | Oscurecerlo hasta ≥3:1 sobre todas las superficies y recalcular la tabla del DESIGN_SYSTEM | P2 | — |
| C-06 | Liquid Glass incoherente. Modal, ConfirmDialog, la paleta Ctrl+K y los toasts son sólidos. MenuPerfil, Asistente y ErrorView repiten `backdrop-filter` propio en lugar de las utilidades de `glass.css`. Las utilidades solo se usan en 5 componentes. | `ui/Modal.module.css`; `ui/ConfirmDialog.module.css`; `bandeja/admin/AdminSearch.module.css`; `feedback/ToastProvider.module.css`; `layout/MenuPerfil.module.css`; `asistente/*.module.css`; `errors/ErrorView.module.css` | Los elementos flotantes no siguen una misma jerarquía visual | Usar `.glass-floating`/`.glass-panel` en todos los elementos flotantes (menús, diálogos, popovers, toasts) con su versión opaca. Tablas, formularios y documentos siguen sólidos (regla del ≈15 %). | P2 | C-01 |
| C-07 | No existe tema oscuro, solo modos de accesibilidad (grises, contraste negativo, alto contraste, fondo claro). | `styles/a11y.css` | — | Fuera de alcance salvo decisión expresa. Verificar los estados en los cuatro modos. | P3 | — |

### 2.2 Carga y skeletons (RF-2)

| ID | Problema | Ubicación | Impacto | Solución propuesta | Prio | Depende de |
|---|---|---|---|---|---|---|
| L-01 | **El `Suspense` de las rutas es global.** La primera vez que se navega a cada página diferida, la aplicación entera, incluidos el sidebar y la barra, se sustituye por el texto «Cargando…» sin estilo. | `app/router.tsx` (`RouteLoadingFallback`); `layout/AppShell.tsx` (`<Outlet />` sin Suspense) | Parpadeo y pérdida del contexto de navegación en cada primera visita | Añadir un `Suspense` dentro del `<main>` del shell con el skeleton de la página y dejar el global solo para las vistas públicas | P1 | — |
| L-02 | Spinner donde el contenido es predecible: NotificacionesCard (lista) y PerfilPage (panel de datos). | `dashboard/NotificacionesCard.tsx`; `dashboard/PerfilPage.tsx` | El contenido «salta» al cargar | Sustituirlo por un skeleton con la estructura real. **Mantener** el spinner en el QR del MFA y la comprobación del enlace (operaciones puntuales). | P2 | L-03 |
| L-03 | El Skeleton es genérico (`block`, `text`, `card`): no reproduce la estructura de DataList, la cabecera del expediente, la línea de tiempo, el checklist, los KPI ni los formularios. | `ui/Skeleton.tsx`; Bandeja, Peticiones, Expediente, DetalleFuncionario, Checklist, AdminDashboard y PanelesInicio | Los cambios de diseño al terminar la carga aumentan el CLS | Composiciones `SkeletonDataList`, `SkeletonHeader`, `SkeletonKpis`, `SkeletonForm` y `SkeletonDocumento`, cada una con un único `role="status"` | P2 | C-01 |
| L-04 | La búsqueda del ADMIN muestra el texto «Cargando expedientes…». | `bandeja/admin/AdminSearchDialog.tsx` | Menor | Filas skeleton | P3 | L-03 |

### 2.3 Microanimaciones (RF-2)

| ID | Problema | Ubicación | Impacto | Solución propuesta | Prio | Depende de |
|---|---|---|---|---|---|---|
| M-01 | **No existe ninguna operación real de eliminación.** El backend no tiene endpoints DELETE y el frontend no elimina nada. Una animación de «desintegración» aplicada a un borrado inexistente sería simulación (CA-G-01). | `backend/openapi.yaml`; `ui/FileUpload.tsx` | — | La única acción real de descarte es **quitar o reemplazar el PDF elegido antes de enviarlo** (local). Propuesta: botón «Quitar archivo» en FileUpload con animación de trituración breve (≤400 ms), anuncio accesible «Archivo quitado» y versión sin movimiento con reduced-motion. **Decisión del responsable.** | P2 | — |
| M-02 | Sin retroalimentación animada en: archivo adjuntado (solo texto), verificar/observar requisito, cambio de estado del badge, envío de la solicitud y expansión de paneles. | `ui/FileUpload.tsx`; `expediente/ChecklistSection.tsx`; `ui/StatusBadge.tsx`; `ui/Timeline.tsx`; `solicitud/NuevaSolicitudPage.tsx` | Las acciones se perciben menos claras | Entrada del archivo adjunto, check animado tras el éxito real de la mutación, transición del badge y expansión con `grid-template-rows`. Nunca antes de la respuesta del backend ni bloqueando la operación. | P2 | C-01 |
| M-03 | Keyframes duplicados: `spin` (Spinner y Button), `aparecer` (MenuPerfil y BotonContraerMenu), además de varios fade-in locales. | módulos citados | Deuda y comportamiento desigual | `styles/motion.css` con keyframes y duraciones únicas (`--duration-*`, `--ease-*`) | P3 | — |
| M-04 | **La mascota del asistente salta indefinidamente** (`saltito 3.5s infinite`). Solo se detiene al abrir el panel o con la preferencia del sistema operativo. | `asistente/AsistenteFlotante.module.css:70` | Riesgo de incumplir el **SC 2.2.2** (nivel A: movimiento automático de más de 5 s sin forma de pausarlo) y distrae a usuarios con TDAH o trastornos vestibulares | Limitar el número de repeticiones y añadir «Reducir animaciones» al panel de accesibilidad (`data-a11y-movimiento`), que también apague skeletons y microanimaciones | P1 | — |

### 2.4 Responsive (RF-3)

| ID | Problema | Ubicación | Impacto | Solución propuesta | Prio | Depende de |
|---|---|---|---|---|---|---|
| R-01 | Table y DataList están duplicados. Table pinta **cada celda dos veces** (tabla y tarjetas) y alterna entre ellas con CSS, lo que duplica los elementos interactivos en el DOM. Además, solo la usa código muerto. | `ui/Table.tsx`; `dashboard/ExpedientesCard.tsx` | Riesgo de duplicar IDs y foco; coste de render | Eliminar el código muerto (ExpedientesCard, AccesosRapidos y Table, si nadie la necesita) o rehacer Table con un solo árbol. DataList es el patrón oficial. | P2 | decisión Q-01 |
| R-02 | DataList oculta los campos `secondary` en ≤640 px (`display:none`). | `ui/DataList.module.css:136` | En móvil se pierde información sin aviso | Ofrecer «Ver más datos» con un `<details>` nativo en lugar de ocultar | P2 | — |
| R-03 | Breakpoints fuera del sistema: 1145, 640, 560, 360, 767 y `max-height: 520`. | Landing, DataList, authForm, asistente | Saltos de diseño desiguales | Normalizar a 480/768/1024/1280 y documentar las excepciones justificadas | P3 | — |
| R-04 | Módulos con maquetación y sin ninguna media query: SeguimientoTramite (174 líneas), SeguimientoPeticionPage (96), KpiCard (153) y NotificacionesCard. | `dashboard/`, `peticiones/`, `ui/` | Por confirmar a 320–375 px | Revisión visual y ajuste | P2 | R-06 |
| R-05 | **INC-24 abierta**: el botón de accesibilidad tapa el pie del login en ≤480 px (las vistas públicas no tienen `#main-content` ni la reserva de espacio). | `styles/a11y.css`; `auth/components/AuthLayout` | Contenido oculto en móvil | Reservar el espacio de los FAB también en AuthLayout y Landing | P1 | — |
| R-06 | Ninguna vista tiene verificación visual responsive registrada a 320/375/768/1024/1280/1440 (jsdom no lo permite). | — | Riesgo sin medir | Capturas CDP con el arnés de fixtures, en los 19 casos × 6 anchos | P1 | — |
| R-07 | El menú hamburguesa **ya existe** (panel lateral en ≤1024 px, con Escape y foco inicial), pero no atrapa el foco (ver A-03). | `layout/AppShell.tsx` | — | Mantenerlo y corregir A-03 | — | A-03 |

### 2.5 Accesibilidad WCAG 2.2 (RF-4)

| ID | Problema | Ubicación | Impacto | Solución propuesta | Prio | Depende de |
|---|---|---|---|---|---|---|
| A-01 | **Todas las rutas comparten el mismo `<title>`**: ninguna vista fija `document.title`. | `app/router.tsx`; `index.html` | Incumple el **SC 2.4.2 (A)**: las pestañas, el historial y el lector de pantalla no distinguen las páginas | Hook `useTituloPagina("Bandeja · SGT-SIAAF")` en cada vista | P1 | — |
| A-02 | **Cambiar de ruta no mueve el foco ni lo anuncia** (SPA). | `layout/AppShell.tsx`; router | El lector de pantalla no sabe que la página cambió y el foco puede quedar en un enlace desaparecido | Mover el foco al `h1` (o a `#main-content`) al cambiar de ruta y anunciar el título en una región `polite` | P1 | A-01 |
| A-03 | El panel lateral móvil no atrapa el foco y el contenido de detrás no queda `inert`: Tab sale detrás del fondo oscurecido. | `layout/AppShell.tsx` | Incumple los SC 2.4.3 y 2.4.11 en móvil | Atributo `inert` en la columna mientras el panel está abierto (nativo y sin dependencias) | P2 | — |
| A-04 | Los toasts crean el nodo `role=status/alert` en el mismo momento que el mensaje. | `feedback/ToastProvider.tsx` | NVDA y VoiceOver suelen no anunciarlos: el resultado de una acción puede pasar inadvertido (SC 4.1.3) | Regiones `polite`/`assertive` persistentes desde el montaje, que solo reciben el texto | P2 | — |
| A-05 | `outline: none` sustituido por `box-shadow` en Input, Modal, AdminSearch, PanelAccesibilidad, ErrorView y ErrorPage. | módulos citados | En modo de colores forzados (Windows) **el foco desaparece** | `outline: 2px solid transparent` además de la sombra | P2 | — |
| A-06 | FileUpload: el texto del campo (`label`) no da nombre accesible al botón «Seleccionar archivo», y el archivo elegido no se anuncia. | `ui/FileUpload.tsx` | El lector de pantalla oye «Seleccionar archivo» sin contexto | `aria-describedby` o `aria-labelledby` hacia la etiqueta y un `role=status` para el archivo elegido | P2 | M-01 |
| A-07 | Sin pruebas (ni axe) en 6 vistas: ForgotPassword, ResetPassword, MfaResetRequest, MfaResetConfirm, PerfilPage y NotificacionesPage. | `features/auth`, `features/dashboard` | Regresiones sin detectar | Pruebas funcionales y de axe | P2 | — |
| A-08 | No hay registro de pruebas manuales con lector de pantalla (NVDA, Orca o VoiceOver) ni de recorridos completos con teclado. | — | No se puede afirmar la conformidad | Protocolo manual por vista con resultados reales | P1 | A-01…A-06 |
| A-09 | Radio no tiene `aria-invalid` (y no se usa). | `ui/Radio.tsx` | — | Corregirlo o eliminarlo junto con Q-01 | P3 | Q-01 |
| A-10 | No hay contenido audiovisual (vídeo o audio grabado), así que los subtítulos y transcripciones (SC 1.2.x) **no aplican** hoy. | — | — | Registrarlo en la declaración de conformidad | — | — |

### 2.6 Teclado y atajos (RF-5)

| ID | Problema | Ubicación | Impacto | Solución propuesta | Prio | Depende de |
|---|---|---|---|---|---|---|
| K-01 | Ctrl+K solo existe en el portal ADMIN. El estudiante y los funcionarios no tienen búsqueda. | `bandeja/admin/AdminSearch*.tsx` | Productividad desigual entre roles | Generalizar la paleta para todos los roles con las fuentes **reales** de cada uno: secciones del menú y expedientes de la bandeja que ya se cargaron. El backend no tiene búsqueda global (BE-09), así que no se inventa ningún endpoint. | P2 | A-03, C-06 |
| K-02 | No hay ayuda de atajos. `aria-keyshortcuts` solo está en el disparador del ADMIN. | — | Los atajos no se descubren | Diálogo «Atajos de teclado» abierto con `?` y desde el menú de usuario, más `aria-keyshortcuts` en cada control | P2 | K-01 |
| K-03 | Los atajos de un solo carácter (`?`, `/`) exigen poder desactivarlos (**SC 2.1.4, A**). | — | Conflicto con el control por voz y los lectores de pantalla | Interruptor «Atajos de una tecla» en el panel de accesibilidad e ignorar los atajos mientras se escribe en `input`, `textarea`, `select` o `contenteditable` | P1 al implementar K-02 | K-02 |
| K-04 | Ctrl+F: no sobrescribirlo. En la bandeja, campo de filtro visible y `/` para enfocarlo (con el mismo interruptor). | `bandeja/BandejaFilters.tsx` | — | Evitar conflictos con la búsqueda nativa | P3 | K-03 |
| K-05 | El SkipLink solo existe en el shell autenticado; las vistas públicas no tienen `#main-content`. | AuthLayout, Landing | Se repite la navegación con teclado | SkipLink y `main` en las vistas públicas (está relacionado con INC-24) | P2 | R-05 |

### 2.7 Arquitectura, integración y QA (RF-6)

| ID | Problema | Ubicación | Impacto | Solución propuesta | Prio |
|---|---|---|---|---|---|
| Q-01 | Código muerto: ExpedientesCard, AccesosRapidos, Table (solo usada por código muerto) y Radio. | ver §1.3 | Ruido y mantenimiento | Eliminarlo con autorización, junto con sus pruebas | P3 |
| Q-02 | Dos sistemas de estado de error: `ui/ErrorState` y StateMessage (8 vistas) frente a `errors/ErrorView` y QueryErrorView (5 vistas). | `components/ui`, `components/errors` | Errores con aspecto y comportamiento distintos | Unificar en ErrorView después de verificar que se conserva el reintento real | P2 |
| Q-03 | La carpeta principal está desfasada 94 commits y tiene cambios obsoletos. | raíz del repo | Riesgo de trabajar sobre código viejo | Todo el trabajo en worktrees desde `develop` | P1 |
| Q-04 | AX-F sigue abierta: 2 commits de documentación sin integrar, DEC-17 duplicada e INC-24 abierta. | `test/ax-f-integracion-regresion` | Se solapa con RF-6 | Cerrar AX-F antes de RF o integrarla en RF-6 | P2 |
| Q-05 | Hay pruebas intermitentes conocidas (ToastProvider por temporización, router.errores) y el equipo local tiene poca memoria. | — | Falsos rojos | `--maxWorkers=4` y contrastar con el CI | P3 |
| Q-06 | ISO/IEC 40500: la edición 2012 equivale a WCAG 2.0. La edición que corresponde a WCAG 2.2 es ISO/IEC 40500:2025; **hay que confirmarlo en el catálogo ISO** antes de citarla en la declaración de conformidad. | documentación | Evita citar una norma equivocada | Verificación documental en RF-6 | P3 |

---

## 3. Propuesta de distribución (aprobada el 2026-12-03; plan definitivo en [`PLAN_REFACTORIZACION_RF_DK010.md`](PLAN_REFACTORIZACION_RF_DK010.md))

El contexto define **6 frentes**, pero el equipo tiene **5 integrantes**. La asignación rota las categorías respecto de LG y AX:

| Tarea | Frente | Responsable propuesto | Antes hizo | Archivos principales | Commit previsto |
|---|---|---|---|---|---|
| RF-1 | Color semántico, contraste y Liquid Glass | **JJOC3S** | componentes LG-B, asistente AX-D | `styles/tokens.css`, `glass.css`, `siaaf-modern.css`; CSS de Alert, Badge, Toast, Modal, ConfirmDialog, AdminSearch y MenuPerfil; `DESIGN_SYSTEM.md` | `feat(ui): tríada semántica de estados, contraste AA y glass coherente (RF-1)` |
| RF-2 | Skeletons y microanimaciones | **Dan1el17** | shell LG-C, menú AX-C | `ui/Skeleton*`, `styles/motion.css`, FileUpload (animación), NotificacionesCard, PerfilPage, Suspense del shell (L-01) y asistente (M-04) | `feat(ui): skeletons estructurales y microanimaciones (RF-2)` |
| RF-3 | Responsive y móvil | **7777-C** | tokens LG-A, QA AX-F | DataList, Table/código muerto (R-01), breakpoints, SeguimientoTramite, SeguimientoPeticion, KpiCard, INC-24 | `feat(responsive): adaptación móvil de listados y vistas (RF-3)` |
| RF-4 | Accesibilidad WCAG 2.2 | **R0yalCode** | sidebar AX-B, documentación | router (títulos y foco), AppShell (`inert`), ToastProvider, `outline` de foco, FileUpload (ARIA) y pruebas de las 6 vistas | `fix(a11y): títulos, foco en navegación, regiones vivas y panel móvil (RF-4)` |
| RF-5 | Teclado y atajos | **JuanCalopinoo** | accesibilidad AX-A, INC-23 | paleta Ctrl+K para todos los roles, ayuda de atajos, interruptor 2.1.4 y SkipLink en las vistas públicas | `feat(teclado): búsqueda Ctrl+K por rol y ayuda de atajos (RF-5)` |
| RF-6 | Auditoría, integración y QA | **integrador central** (autor de los commits: R0yalCode) | — | informe final, regresión, capturas responsive, protocolo con lector de pantalla y verificación de CI y Security | `test(rf): regresión integral y declaración de conformidad (RF-6)` |

**Orden y archivos compartidos.** RF-1 va primero, porque las demás tareas consumen sus tokens. Después, RF-2 en paralelo con RF-3. Luego RF-4 y RF-5 (las dos tocan AppShell: RF-4 antes). RF-6 se encarga de la integración final. Cada tarea tiene su propia rama desde `develop` y su propio worktree, y cada merge en `develop` necesita una autorización independiente.

| Archivo compartido | Propietario | Los demás |
|---|---|---|
| `AppShell.tsx` | RF-4 | RF-2 (Suspense) y RF-5 (atajos), después y coordinados |
| `Modal`, `Toast` | RF-1 (CSS) | RF-4 (comportamiento) |
| `FileUpload` | RF-2 (animación) | RF-4 (ARIA), después |
| `PanelAccesibilidad` | RF-5 (interruptor de atajos) | RF-2 (movimiento), coordinados |

**Fuera de alcance (restricciones vigentes):** backend, `openapi.yaml`, dependencias nuevas (las animaciones se harán con CSS y Web Animations API, sin bibliotecas), endpoints de búsqueda o eliminación inventados y FE-T1213.
