# design.md — Design System de SGT-SIAAF

> **Proyecto:** SGT-SIAAF, Sistema de Gestión de Titulación de la Universidad Nacional de Loja (UNL).
> **Asignatura:** Desarrollo Basado en Plataformas, APE 07 «Design System, prototipado y estructura arquitectónica frontend».
> **Base verificada:** rama `develop`, commit `c56e0a8` (2026-12-09). Frontend React 19 + TypeScript + Vite en `frontend/`.
> **Naturaleza del documento:** artefacto complementario del desarrollo guiado por especificaciones (SDD). No es un archivo nativo de GitHub Spec Kit; reúne en un solo lugar los acuerdos de diseño que hoy están repartidos entre el código y varios documentos.

## 0. Propósito, alcance y convenciones

### 0.1 Propósito

Este documento es la referencia común del equipo para diseñar, implementar y revisar interfaces de SGT-SIAAF. Recoge los acuerdos de los cuatro temas de la ACD 7:

1. Diseño centrado en el usuario (§1).
2. Tendencias modernas de diseño y componentes (§2).
3. Diseño responsivo, accesibilidad y calidad (§3).
4. Arquitectura frontend, Design Systems y `design.md` (§4).

### 0.2 Alcance

- Cubre el frontend web de titulación: portal del estudiante, portales de los roles operativos, autenticación y páginas de error.
- No define reglas de negocio ni permisos. La autorización efectiva y la validación definitiva pertenecen al backend Django REST Framework; la interfaz solo las refleja (ver §4.5).
- No sustituye a los documentos de detalle: los enlaza.

### 0.3 Fuentes de verdad

| Tema | Fuente única | Este documento |
|---|---|---|
| Valores de color, tipografía, espaciado, radios, sombras, capas | `frontend/src/styles/tokens.css` | Resume los tokens y su uso |
| Catálogo detallado, contraste medido, variantes visuales | `docs/frontend/DESIGN_SYSTEM.md` | Lo resume y lo enlaza |
| Especificaciones de interfaz por vista | `diseno-ui/ui/titulacion-v2/especificaciones/01…08` | Las referencia |
| Estados reales de expediente, petición y checklist | `frontend/src/lib/estados.ts` | Usa sus etiquetas |
| Rutas | `frontend/src/app/router.tsx` | Las enumera |
| Contrato API | `backend/src/config/urls.py`, `openapi.yaml` | Enlaza la trazabilidad |

Si este documento y el código no coinciden, **manda el código** y se corrige este documento.

### 0.4 Estado de cada acuerdo

Cada acuerdo lleva una de estas marcas:

| Marca | Significado |
|---|---|
| **[Vigente]** | Acuerdo ya implementado y comprobable en el código o en las pruebas de `develop`. |
| **[Propuesto APE 07]** | Acuerdo nuevo formulado durante el APE 07. Todavía no está aplicado en todo el código o requiere decisión del equipo. |

No se presentan como vigentes decisiones que no se hayan comprobado.

### 0.5 Mantenimiento

- Toda pantalla o componente nuevo debe respetar los acuerdos **[Vigente]**.
- Un cambio de token se hace en `tokens.css` y, si altera un acuerdo, se refleja aquí en el mismo cambio.
- Un acuerdo **[Propuesto APE 07]** pasa a **[Vigente]** cuando se implementa y se verifica con pruebas.

## Índice

1. [Diseño centrado en el usuario](#1-diseño-centrado-en-el-usuario)
2. [Tendencias modernas de diseño y componentes](#2-tendencias-modernas-de-diseño-y-componentes)
3. [Diseño responsivo, accesibilidad y calidad](#3-diseño-responsivo-accesibilidad-y-calidad)
4. [Arquitectura frontend, Design Systems y design.md](#4-arquitectura-frontend-design-systems-y-designmd)
5. [Artefactos del APE 07](#5-artefactos-del-ape-07)
6. [Referencias](#6-referencias)

## 1. Diseño centrado en el usuario

Se sigue el enfoque de diseño centrado en las personas de ISO 9241-210: entender el contexto de uso, especificar requisitos de los usuarios, producir soluciones de diseño y evaluarlas contra esos requisitos.

### 1.1 UI, UX y CX en SGT-SIAAF

| Nivel | Qué abarca | Cómo se concreta en el sistema |
|---|---|---|
| **UI** (interfaz) | Elementos visibles y operables: tipografía, color, botones, campos, tarjetas, diálogos | Componentes de `frontend/src/components/ui` con tokens de `tokens.css` (§2) |
| **UX** (experiencia de uso) | Facilidad para completar una tarea: recorrido, número de pasos, claridad de los estados y de los errores | Flujo «cargar documento»: el estudiante encuentra la petición, elige el PDF, lo revisa, confirma y ve el progreso real hasta la confirmación del servidor |
| **CX** (experiencia del cliente) | Percepción global del servicio de titulación de la UNL, en todos los puntos de contacto | Coherencia con la identidad institucional y el acceso SAC, notificaciones internas, trazabilidad del trámite y mensajes en lenguaje institucional y no técnico |

**[Vigente]** La UI está al servicio de la UX: ningún componente se añade solo por estética si no aclara una tarea o un estado real.

### 1.2 Principios de usabilidad aplicados

| Principio | Acuerdo | Estado |
|---|---|---|
| Visibilidad del estado del sistema | Toda operación remota muestra carga (`Skeleton`, `Spinner`, `aria-busy`), resultado (toast, `Alert`) y estado del trámite (`StatusBadge`, `Timeline`) | [Vigente] |
| Correspondencia con el mundo real | Etiquetas en el lenguaje del trámite («Mi trámite», «Documentos», «Solicitar emisión»); el estudiante ve estados en lenguaje claro («En preparación», «Con observaciones») | [Vigente] |
| Control y libertad del usuario | Diálogos cancelables con Escape; quitar un archivo pide confirmación; los envíos importantes usan `ConfirmDialog` | [Vigente] |
| Consistencia y estándares | Un único shell (`AppShell`), un único catálogo de estados (`lib/estados.ts`) y los mismos componentes en todos los portales | [Vigente] |
| Prevención de errores | Validación previa del PDF en el cliente (extensión, MIME, firma `%PDF`, máximo 10 MB); botón de envío deshabilitado hasta revisar y confirmar el archivo; sin dobles envíos | [Vigente] |
| Reconocer antes que recordar | Navegación lateral con las secciones autorizadas del rol; migas de pan en rutas profundas | [Vigente] |
| Mensajes de error útiles | El mensaje explica qué pasó y qué hacer; nunca muestra trazas ni mensajes técnicos del servidor | [Vigente] |
| Diseño minimalista | No se muestran cifras, porcentajes ni datos que el backend no proporcione | [Vigente] |

### 1.3 Usuarios y roles

Los roles son los definidos en el backend (`backend/src/apps/authentication/adapters/models.py`). No existen otros perfiles en el sistema.

| Rol | Portal | Necesidades principales |
|---|---|---|
| `ESTUDIANTE` | Portal del estudiante (`/estudiante`) | Saber en qué etapa está su trámite, qué le falta y qué debe hacer; solicitar emisiones y cargar PDF; subsanar observaciones; recibir avisos |
| `SECRETARIA_CARRERA` | Gestión de titulación (`/bandeja`) | Ver los expedientes de su carrera, admitirlos, emitir y cargar certificados que le corresponden |
| `SECRETARIO_ABOGADO` | `/bandeja` | Verificar el checklist de requisitos, registrar observaciones y emitir el informe de aptitud |
| `ANALISTA_APOYO` | `/bandeja` | Apoyar la verificación del checklist |
| `DECANO` | `/bandeja` | Revisar el informe y registrar la declaratoria de aptitud firmada |
| `DIRECTOR_CARRERA` | `/bandeja` | Supervisar los trámites de su carrera |
| `ADMINISTRADOR` | `/bandeja` (variante «SIAAF Modern») | Supervisar el sistema, ver indicadores reales y acceder a la consola de administración |

**[Vigente]** El rol «Responsable de dependencia» se retiró del sistema (fase RR, 2026-12-07) y no tiene vistas. Los roles «Docente» y «Tutor» de los prototipos de referencia no existen y no se implementan.

### 1.4 Organización de los flujos de interacción

**[Vigente]** Después del inicio de sesión (credenciales y segundo factor), cada usuario llega al inicio de su rol (`auth/redirect.ts`): el estudiante a `/estudiante` y los roles operativos a `/bandeja`.

Flujos principales:

| Flujo | Actor | Recorrido |
|---|---|---|
| Iniciar el trámite | Estudiante | Inicio → Nueva solicitud → expediente en borrador |
| **Cargar un documento** (flujo del APE 07) | Estudiante | Inicio o menú → Documentos (`/expedientes/:id/peticiones`) → «Cargar documento» → elegir PDF → revisar y confirmar → «Cargar documento» → progreso → confirmación |
| Seguir una petición | Estudiante | Documentos → «Ver seguimiento» (`/expedientes/:id/peticiones/:peticionId`) |
| Revisar expedientes | Roles operativos | Bandeja → filtro → detalle (`/bandeja/:id`) → checklist, observaciones o resoluciones según el rol |

El detalle del flujo de carga está en `docs/ape-07/user-flow/`.

### 1.5 Retroalimentación y estados de la interfaz

**[Vigente]** Cada vista contempla, cuando aplica, estos estados:

| Estado | Componente | Comportamiento |
|---|---|---|
| Carga | `Skeleton`, `Spinner`, botón con `loading` | Forma del contenido o indicador dentro del control; el botón no admite un segundo clic |
| Vacío | `EmptyState` | Explica por qué no hay datos y, si existe, ofrece la acción siguiente |
| Éxito | `ToastProvider`, estado «completado» de `FileUploadProgress` | Confirmación solo tras la respuesta real del servidor (p. ej. «Documento cargado (versión N).») |
| Error de validación (400/422) | `Alert`, error del campo | Mensaje junto al campo o en la tarjeta del archivo, con «Reintentar» si es seguro |
| Sin permiso (403) | `ForbiddenState` | Se muestra dentro de la vista; no se ofrece la acción |
| No encontrado (404) | `NotFoundState` / página 404 | Recurso inexistente o ajeno |
| Sesión expirada (401) | Página `/sesion-expirada` | Se cierra la sesión y se pide volver a ingresar |
| Error del servicio (500/503, red) | `ErrorState`, `QueryErrorView` | Mensaje comprensible y reintento real |

**[Vigente]** Los textos de error se redactan para el usuario: dicen qué ocurrió y cómo seguir, sin códigos internos ni trazas.

**[Propuesto APE 07]** Cada nueva vista documentará sus estados (carga, vacío, éxito, error) en su especificación antes de implementarse, usando la tabla anterior como lista de comprobación.

## 2. Tendencias modernas de diseño y componentes

### 2.1 Identidad visual

**[Vigente]** La identidad parte de la imagen institucional de la UNL y del acceso SAC:

- **Azul marino institucional** `#13294b` (`--color-brand`): barra lateral, títulos y cabeceras.
- **Azul de interacción** `#004c7b` (`--color-primary`): botones primarios, enlaces, foco y progreso.
- **Dorado** `#c8a333` (`--color-accent`): solo sobre azul marino (elemento activo, contadores, foco en la barra lateral). Sobre fondos claros se usa el dorado oscuro `#8a6a12` (`--color-accent-text`), porque el dorado normal solo alcanza 2,40:1.

Tendencias adoptadas con criterio funcional:

| Tendencia | Uso en SGT-SIAAF | Límite acordado |
|---|---|---|
| Diseño basado en tokens | Todo color, tamaño, radio, sombra y duración sale de `tokens.css` | Ningún componente usa valores literales de color o tamaño |
| Superficies translúcidas («Liquid Glass») | Barra lateral, barra superior, encabezado (*hero*), tarjetas de acción y KPI destacados | **Nunca** en tablas, formularios, documentos ni textos largos; respaldo opaco con `prefers-reduced-transparency` |
| Tarjetas y listas adaptables | `Card`, `DataList`, `KpiCard` | Las tablas rígidas se sustituyen por `DataList`, que pasa a tarjetas en móvil |
| Microinteracciones | Progreso real de carga, animación al quitar un archivo, entrada suave de paneles | Duración de 150 a 250 ms; se anulan con `prefers-reduced-motion` |

### 2.2 Tipografía

**[Vigente]** Familia **Inter** (licencia SIL OFL 1.1), autoalojada en `frontend/public/assets/fonts/inter/`, pesos 400, 500, 600 y 700. No hay recursos tipográficos externos en tiempo de ejecución.

| Token | Tamaño | Uso |
|---|---|---|
| `--text-xs` | 12 px | Etiquetas, badges, metadatos |
| `--text-sm` | 14 px | Texto base de la aplicación |
| `--text-md` | 16 px | Títulos de tarjeta (`h3`), campos en móvil |
| `--text-lg` | 20 px | Títulos de sección (`h2`), diálogos |
| `--text-xl` | 24 px | `h1` en móvil |
| `--text-2xl` | 30 px | `h1` y cifras KPI |

### 2.3 Paleta cromática y tokens semánticos

**[Vigente]** Neutros: fondo de página `#f2f5f8`, superficie `#ffffff`, texto `#1f2937`, títulos `#13294b`, texto atenuado `#4b5563`, texto secundario `#646d7c` y borde de controles `#78818f`.

**[Vigente]** Cada estado semántico tiene la misma tríada en todo el sistema (fondo suave, fondo de chip, borde, texto y color sólido):

| Tono | Texto | Sólido | Significado |
|---|---|---|---|
| `success` (éxito) | `#065f46` | `#15803d` | Concluido o validado |
| `info` (información) | `#1e40af` | `#004c7b` | En curso o en manos de la institución |
| `warning` (advertencia) | `#92400e` | `#b45309` | Requiere corrección o atención |
| `danger` (error) | `#991b1b` | `#b91c1c` | Cancelado, vencido, error o acción destructiva |
| `neutral` | `#4b5563` | `#646d7c` | Sin iniciar o pendiente |

**[Vigente]** El color nunca es el único indicador: todo estado lleva texto y, en badges, alertas y avisos, un icono.

**[Vigente]** Los estados reales del backend se presentan siempre con la correspondencia de `frontend/src/lib/estados.ts`. Por ejemplo, la petición `CARGADO` se muestra como «Cargado» en tono `success` y `OBSERVADO` como «Observado» en tono `warning`.

### 2.4 Jerarquía visual y espaciado

**[Vigente]**

- Un `h1` por pantalla y jerarquía `h1 → h2 → h3` sin saltos.
- Una sola acción primaria por zona; las demás son secundarias o *ghost*.
- Escala de espaciado de 4 px (`--space-1` a `--space-16`), radios de 4 a 16 px y tres niveles de elevación (tarjeta, elevado y superpuesto).

### 2.5 Componentes reutilizables

**[Vigente]** Catálogo en `frontend/src/components/ui` (exportado por `index.ts`); `AppShell` y `SkipLink` están en `frontend/src/components/layout`. Detalle completo en `docs/frontend/DESIGN_SYSTEM.md` §7.

| Familia | Componentes |
|---|---|
| Acciones | `Button` (`primary`, `secondary`, `ghost`, `danger`), `ConfirmDialog` / `useConfirm` |
| Formularios | `Input`, `Select`, `Textarea`, `Checkbox`, `Radio`, `FileUpload`, `FileUploadProgress`, `PdfPreview` |
| Presentación de datos | `Card`, `DataList`, `Table`, `KpiCard`, `KpiGrid`, `BarChart`, `Timeline`, `StatusBadge`, `Badge` |
| Navegación | `AppShell` (layout), `Breadcrumbs`, `Pagination`, `SkipLink` |
| Retroalimentación | `Alert`, `ToastProvider`, `Spinner`, `Skeleton`, `ProgressBar`, `EmptyState`, `ErrorState`, `ForbiddenState`, `NotFoundState` |
| Superpuestos | `Modal`, `ConfirmDialog` |

### 2.6 Formularios, tablas, tarjetas y navegación

| Patrón | Acuerdo | Justificación | Estado |
|---|---|---|---|
| Formularios | Etiqueta visible siempre asociada; pista debajo; error junto al campo con `aria-describedby`; asterisco visual más `required` | El usuario sabe qué escribir y qué corregir sin depender del color | [Vigente] |
| Carga de archivos | `FileUpload` con zona de arrastre y botón, validación previa, vista previa, confirmación de revisión y progreso real | Evita enviar un PDF equivocado o inválido | [Vigente] |
| Listados | `DataList`: filas en escritorio y tarjetas en móvil; estado con `StatusBadge`; acciones al final de cada elemento | Una tabla rígida desborda en pantallas pequeñas | [Vigente] |
| Tarjetas | `Card` con título, icono opcional y acciones | Agrupa información relacionada y crea secciones navegables | [Vigente] |
| Navegación | `AppShell`: barra lateral con las secciones autorizadas del rol, barra superior con notificaciones y menú de usuario, migas de pan en rutas profundas | Mismo esquema mental en todos los portales | [Vigente] |

### 2.7 Estados visuales de los controles

**[Vigente]**

- *hover*: fondo sutil o borde primario;
- *active*: desplazamiento de 1 px;
- *focus*: contorno de 2 px en `--color-primary` (dorado en la barra lateral);
- *disabled*: opacidad reducida y `cursor: not-allowed`;
- *loading*: `aria-busy`, spinner y control deshabilitado.

### 2.8 Consistencia entre módulos

- **[Vigente]** Un solo shell, un solo catálogo de componentes y un solo mapa de estados para todos los portales.
- **[Vigente]** La variante «SIAAF Modern» del administrador solo cambia la identidad (`data-visual="siaaf-modern"`); los estados y el borde de los controles son los globales, y una prueba (`contraste.test.ts`) impide redefinirlos.
- **[Propuesto APE 07]** Ninguna feature define colores propios: si necesita un color nuevo, se propone primero como token en `tokens.css` y se documenta en esta sección.

## 3. Diseño responsivo, accesibilidad y calidad

### 3.1 Adaptación a escritorio, tableta y móvil

**[Vigente]** Diseño *mobile-aware* con puntos de corte en CSS (`@media`) sobre los mismos componentes; no hay versiones separadas de las pantallas.

| Ancho | Dispositivo de referencia | Comportamiento |
|---|---|---|
| > 1280 px | Escritorio | KPI en 4 columnas; contenido a dos columnas |
| ≤ 1280 px | Portátil | KPI en 2 columnas |
| ≤ 1024 px | Tableta | La barra lateral pasa a panel deslizante («Abrir menú»; se cierra con Escape o tocando el fondo); contenido a una columna |
| ≤ 768 px | Tableta vertical / móvil grande | Campos a 16 px (evita el zoom automático de iOS); `h1` a 24 px; línea de tiempo vertical |
| ≤ 640 px | Móvil | `DataList` en tarjetas verticales; acciones a todo el ancho |
| ≤ 480 px | Móvil pequeño | KPI a 1 columna; los diálogos se muestran como hoja inferior |

### 3.2 Comportamiento de los componentes en pantallas pequeñas

| Componente | Escritorio | Móvil | Estado |
|---|---|---|---|
| `AppShell` | Barra lateral fija y contraíble | Panel lateral bajo demanda; barra superior compacta | [Vigente] |
| `DataList` | Filas con datos en columnas | Tarjetas con estado, datos y acciones apiladas | [Vigente] |
| `Modal` | Diálogo centrado | Hoja inferior a todo el ancho (≤ 480 px) | [Vigente] |
| Carga y revisión de documentos | Dos columnas: archivo y vista previa | Una columna: la vista previa debajo del archivo | [Vigente] |
| Controles táctiles | 40 px de alto | 44 px con `@media (pointer: coarse)` | [Vigente] |

**[Vigente]** Ninguna acción depende del *hover*: todo lo que se ofrece en escritorio está disponible en pantallas táctiles.

**[Propuesto APE 07]** Cada vista nueva se revisa al menos en 390 × 844 y 1440 × 900 sin desplazamiento horizontal antes de integrarse (los resultados de este APE están en `docs/ape-07/accesibilidad.md`).

### 3.3 Contraste

**[Vigente]**

- Texto normal: al menos 4,5:1; texto grande y componentes de interfaz (bordes de campos, iconos con significado): al menos 3:1.
- Los pares de color se verifican automáticamente en `frontend/src/styles/contraste.test.ts`, que lee `tokens.css` y comprueba cada estado en cuatro modos (general, administrador, alto contraste y fondo claro).
- Prohibido: dorado `#c8a333` como texto sobre fondo claro y `#e5e7eb` como borde de un control.

### 3.4 Navegación por teclado y foco visible

**[Vigente]**

- Primer elemento enfocable: enlace «Saltar al contenido» (`SkipLink`) hacia el único `<main>`.
- Orden de tabulación igual al orden visual; sin `tabindex` positivos.
- Foco visible en todos los controles: `:focus-visible` con contorno de 2 px y separación de 2 px (`global.css`); 3 px negros en el modo de alto contraste (`a11y.css`).
- `Modal` y `ConfirmDialog`: retienen el foco dentro del diálogo, lo devuelven al control que los abrió y se cierran con Escape.
- El panel lateral móvil se cierra con Escape.

### 3.5 Etiquetas, formularios y mensajes de error

**[Vigente]**

- Cada campo tiene una etiqueta visible asociada (`<label for>` o `aria-labelledby`); el marcador de texto no sustituye a la etiqueta.
- El error se asocia al campo con `aria-describedby` y el campo se marca con `aria-invalid`.
- Los botones que repiten el mismo texto en un listado llevan un nombre accesible único (p. ej. «Cargar documento: Récord académico»).
- Los mensajes de error dicen qué ocurrió y cómo seguir («El archivo debe pesar como máximo 10 MB.»), sin códigos ni trazas del servidor.
- Los avisos de estado usan regiones vivas (`role="status"`, `aria-live="polite"`) y los de error `role="alert"`.

### 3.6 Preferencias del usuario

**[Vigente]**

- `prefers-reduced-motion`: se anulan animaciones y desplazamientos.
- `prefers-reduced-transparency`: las superficies de vidrio pasan a opacas.
- `forced-colors`: se conservan bordes reales.
- Panel de accesibilidad propio (`features/accesibilidad`): escala de texto (90 % a 160 %), modos de color (escala de grises, alto contraste, contraste negativo, fondo claro), subrayado de enlaces y lectura en voz alta.

### 3.7 Criterios WCAG 2.2 aplicables

Criterios de nivel A y AA que el equipo toma como referencia para las pantallas de titulación. **No se declara conformidad completa con WCAG 2.2**: la conformidad exige una auditoría de todas las páginas, con tecnologías de apoyo, que no se ha realizado.

| Criterio | Aplicación en SGT-SIAAF |
|---|---|
| 1.3.1 Información y relaciones (A) | Encabezados jerárquicos, listas semánticas en `DataList`, etiquetas asociadas |
| 1.4.1 Uso del color (A) | Estados con texto e icono además del color |
| 1.4.3 Contraste mínimo (AA) | Texto ≥ 4,5:1, verificado por prueba automática |
| 1.4.10 Reajuste del contenido (AA) | Objetivo: sin desplazamiento horizontal a 320 px de ancho (comprobado por vista en las revisiones registradas) |
| 1.4.11 Contraste no textual (AA) | Bordes de controles ≥ 3:1 (`#78818f`) |
| 2.1.1 Teclado (A) | Todas las acciones operables con teclado |
| 2.4.1 Evitar bloques (A) | Enlace «Saltar al contenido» |
| 2.4.3 Orden del foco (A) | Orden de tabulación igual al visual; foco atrapado en diálogos |
| 2.4.7 Foco visible (AA) | `:focus-visible` en todos los controles |
| 2.4.11 Foco no oculto, mínimo (AA, nuevo en 2.2) | Las tarjetas usan `scroll-margin-top` para quedar bajo la barra superior fija; no hay un `scroll-padding-top` global, así que el resto de controles se revisa manualmente |
| 2.5.8 Tamaño del objetivo, mínimo (AA, nuevo en 2.2) | Controles de 40 px (44 px en táctil), por encima de 24 × 24 px |
| 3.3.1 Identificación de errores (A) | Error en texto junto al campo |
| 3.3.2 Etiquetas o instrucciones (A) | Etiqueta y pista visibles («Solo archivos PDF de hasta 10 MB.») |
| 4.1.2 Nombre, función y valor (A) | Componentes nativos o con ARIA probados con `vitest-axe` |
| 4.1.3 Mensajes de estado (AA) | Toasts y progreso en regiones vivas |

### 3.8 Calidad y verificación

**[Vigente]** Antes de integrar un cambio de interfaz se ejecutan `npm run lint` (incluye `eslint-plugin-jsx-a11y`), `npm run typecheck`, `npm run test` (incluye pruebas `vitest-axe`) y `npm run build`. Las comprobaciones manuales del APE 07 y sus resultados están en `docs/ape-07/accesibilidad.md`.

## 4. Arquitectura frontend, Design Systems y design.md

### 4.1 Tecnología real

**[Vigente]** El frontend de SGT-SIAAF está construido con **React 19 + TypeScript (modo estricto) + Vite 8**, React Router 7 (rutas con carga diferida), TanStack Query 5 (datos del servidor), CSS Modules con tokens, y Vitest + Testing Library + MSW + `vitest-axe` para las pruebas.

El enunciado del APE 07 menciona Angular. **El proyecto no usa Angular** y no se introduce: la tabla de §4.3 muestra cómo cada responsabilidad que Angular organiza (módulos, componentes, servicios, *guards*, *interceptors*, rutas) tiene su equivalente en la arquitectura real.

### 4.2 Organización por features

```
frontend/src/
├── app/            # Arranque: App, proveedores, router, páginas 404 y 401
├── api/            # Acceso a la API: client.ts (request con fetch + JWT + tiempo límite,
│   │               #   uploadWithProgress con XMLHttpRequest), errors.ts
│   ├── endpoints/  # Un módulo por recurso: auth, expedientes, peticiones,
│   │               #   checklist, notificaciones, resoluciones, miTramite, perfilAcademico
│   └── types/      # Modelos (tipos TypeScript) del contrato
├── auth/           # Sesión: AuthContext, jwt, storage, guards, redirección por rol, roles
├── components/
│   ├── ui/         # Design System: componentes reutilizables sin lógica de negocio
│   ├── layout/     # AppShell, StudentLayout, AppLayout, SkipLink, MenuPerfil
│   ├── errors/     # Vistas de error unificadas y clasificación de errores
│   └── feedback/   # ErrorBoundary, ToastProvider
├── features/       # 11 features verticales: accesibilidad, asistente, auth, bandeja,
│                   #   cuenta, dashboard, expediente, landing, no-habilitado,
│                   #   peticiones, solicitud (+ index.ts)
├── lib/            # Utilidades puras: validación de archivos, estados, fechas, errores
├── mocks/          # Manejadores MSW (solo pruebas)
├── styles/         # tokens.css, global.css, a11y.css, glass.css, siaaf-modern.css
└── test/           # Configuración de pruebas
```

Cada feature agrupa sus páginas (`*Page.tsx`), sus componentes propios, sus consultas (`queries.ts`, TanStack Query) y sus reglas de presentación (p. ej. `accionesPeticion.ts`). Expone su API pública mediante `index.ts`.

**[Vigente]** ESLint prohíbe importar módulos internos de otra feature (`no-restricted-imports` con el patrón `@/features/*/*`): una feature solo consume lo que otra exporta en su `index.ts`.

### 4.3 Responsabilidades y correspondencia con Angular

| Responsabilidad | Angular (enunciado) | SGT-SIAAF (real) |
|---|---|---|
| Módulo de funcionalidad | *Feature module* / carpeta de feature | `features/<feature>/` con `index.ts` |
| Página | Componente enrutado | `features/*/…Page.tsx` (carga diferida en `router.tsx`) |
| Componente compartido | *Shared module* | `components/ui`, `components/layout` |
| Servicio de acceso a API | `@Injectable` con `HttpClient` | `api/endpoints/*.ts` (funciones) + `features/*/queries.ts` (caché, invalidación) |
| Interceptor HTTP | `HttpInterceptor` | `api/client.ts`: añade `Authorization: Bearer`, tiempo límite y manejador global de 401 |
| Guard | `CanActivate` | `auth/guards.tsx`: `RequireAuth`, `RequireRole`, `RedirectIfAuthenticated` |
| Modelos | Interfaces | `api/types/api.ts` y tipos exportados por cada endpoint |
| Rutas | `Routes` | `app/router.tsx` |
| Estado global | Servicios con *signals* o NgRx | `AuthContext` (sesión), TanStack Query (datos del servidor), `AccesibilidadContext` (preferencias) |

### 4.4 Servicios y comunicación con la API

**[Vigente]**

- Las llamadas pasan por `api/client.ts`: `request` (JSON) y `uploadWithProgress` (subidas con progreso real mediante XMLHttpRequest). La única excepción es `lib/download.ts`, que usa `fetch` con el mismo token para las descargas autenticadas de PDF. Ningún componente llama a `fetch` directamente.
- La URL base se toma de `VITE_API_BASE_URL` y se valida al arrancar (`lib/env.ts`).
- Las respuestas de error se normalizan en `ApiError` (`api/errors.ts`) y se traducen a mensajes y estados de interfaz en `lib/apiErrorPresentation.ts`.
- Los envíos de archivos usan `multipart/form-data` con el campo `archivo`, sin fijar `Content-Type` a mano.

### 4.5 Separación de responsabilidades y autoridad del backend

**[Vigente]**

| Capa | Responsabilidad | No hace |
|---|---|---|
| Componente de interfaz | Presentar, capturar acciones, mostrar estados | No llama a la API ni decide permisos |
| Página / feature | Orquestar consultas y mutaciones, componer componentes | No contiene estilos sueltos ni valores literales |
| Servicio (`api/endpoints`) | Construir la petición HTTP según el contrato | No conoce la interfaz |
| Backend (DRF) | Autorización efectiva (RBAC + ámbito), reglas de negocio, validación definitiva | — |

Las reglas de interfaz (`accionesPeticion.ts`, `accionesPorRolEstado.ts`) solo ocultan acciones que el backend rechazaría; **no sustituyen** su autorización. Si la interfaz y el backend discrepan, gana el backend y la diferencia se documenta (p. ej. la regla de carga de documentos de la Secretaría en `accionesPeticion.ts`).

### 4.6 Layout reutilizable: `AppShell`

**[Vigente]** `frontend/src/components/layout/AppShell.tsx` es el layout común de toda la aplicación autenticada.

- **Responsabilidad:** estructura de página accesible: `SkipLink`, `<aside>` con la navegación (`<nav aria-label="Navegación principal">`), `<header>` con notificaciones y menú de usuario, y un único `<main id="main-content">` donde se renderiza la ruta (`<Outlet />`).
- **Funcionalidad:** barra lateral contraíble en escritorio (preferencia guardada en `localStorage`), panel deslizante en ≤ 1024 px, contador de notificaciones no leídas, menú de perfil y cierre de sesión con confirmación.
- **Reutilización:** se configura por propiedades (`portalLabel`, `navItems`, `profileTo`, `notificationsTo`, `unreadCount`, `userName`, `userRole`, `visual`, `glass`, `topbarSlot`). Lo usan:
  - `StudentLayout`: «Portal del estudiante» con Inicio, Mi trámite, Documentos, Notificaciones y Mi perfil.
  - `AppLayout`: «Gestión de titulación» para los seis roles operativos, con la bandeja, notificaciones, perfil y, para el administrador, la variante «SIAAF Modern» y la consola de administración.
- **Verificación:** `AppShell.test.tsx` (6 pruebas), `StudentLayout.test.tsx` (10) y `AppLayout.test.tsx` (11) pasan en la rama del APE 07.

Componente reutilizable complementario: `components/ui/FileUpload.tsx` (24 pruebas), usado en la carga de peticiones (`features/peticiones`), la subsanación del checklist (`features/expediente`) y las declaratorias (`features/bandeja`).

### 4.7 Relación entre el Design System y la arquitectura

- Los **tokens** (`styles/tokens.css`) son la capa más baja: definen el lenguaje visual.
- Los **componentes** de `components/ui` y `components/layout` solo consumen tokens y no conocen la API.
- Las **features** componen esos componentes con datos reales obtenidos por los **servicios**.
- Este `design.md` documenta los acuerdos de las tres capas; las especificaciones (`sgt-siaaf/specs/003-frontend-titulacion`, `diseno-ui/ui/titulacion-v2/especificaciones`) definen qué vista existe y con qué datos.

**[Propuesto APE 07]** Todo componente nuevo de `components/ui` se registra en §2.5 en el mismo cambio que lo introduce, con su nota de accesibilidad.

**[Propuesto APE 07]** `docs/02-arquitectura/arquitectura-frontend.md` describe todavía la fase F0–F1 (vistas como *stubs*, 9 features); debe actualizarse con la estructura de §4.2.

## 5. Artefactos del APE 07

| Artefacto | Ubicación |
|---|---|
| User flow de la carga de documentos | `docs/ape-07/user-flow/` |
| Prototipo de dos estados conectados (escritorio y móvil) | `docs/ape-07/prototipo/` |
| Revisión básica de accesibilidad | `docs/ape-07/accesibilidad.md` |
| Matriz de trazabilidad | `docs/ape-07/trazabilidad.md` |
| Evidencias de ejecución (capturas reales: escritorio, móvil, tres roles y estados de error) | `docs/ape-07/evidencias/` |
| Índice de artefactos y reparto | `docs/ape-07/README.md` |

## 6. Referencias

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*. https://www.w3.org/TR/WCAG22/
- ISO 9241-210:2019, *Ergonomics of human-system interaction — Human-centred design for interactive systems*.
- Google, *Material Design 3*. https://m3.material.io/
- Mozilla, *MDN Web Docs*. https://developer.mozilla.org/
- React, documentación oficial. https://react.dev/
