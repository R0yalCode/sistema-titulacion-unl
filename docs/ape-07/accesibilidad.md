# Revisión básica de accesibilidad y adaptación — APE 07

Fecha de ejecución: 2026-12-10. Base: rama `docs/ape07-design-system` (frontend idéntico a `develop` `c56e0a8`).

**Alcance:** comprobaciones básicas sobre el flujo de carga de documentos y una vista representativa por rol. **No es una auditoría de conformidad WCAG 2.2**: no se probaron lectores de pantalla reales, zoom del 200 %, todas las páginas ni todos los estados.

## 1. Entorno

| Elemento | Valor |
|---|---|
| Sistema | Compilación de producción del frontend servida en un puerto aislado, con proxy a la API real del entorno local |
| Navegador | Google Chrome (headless) controlado por Chrome DevTools Protocol |
| Tamaños | Escritorio 1440 × 900; móvil 390 × 844 y 320 × 640 con emulación táctil (`pointer: coarse` verdadero) |
| Cuentas | Tres cuentas de prueba ficticias creadas para el APE 07 (ESTUDIANTE, SECRETARIA_CARRERA y ADMINISTRADOR), con segundo factor registrado por el flujo normal de la aplicación |
| Herramienta automática | axe-core 4.14.0 (presente ya en `node_modules` como dependencia de `vitest-axe`; no se añadió ninguna dependencia), reglas `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` |

Vistas revisadas: «Peticiones documentales» y diálogo «Cargar documento» (estudiante y secretaria), panel del estudiante (`/estudiante`) y panel del administrador (`/bandeja`).

## 2. Comprobaciones automáticas del repositorio

| Comando | Resultado |
|---|---|
| `npm run lint` (incluye `eslint-plugin-jsx-a11y`) | Sin errores |
| `npm run typecheck` | Sin errores |
| `npm run test` | 107 archivos, **812/812** pruebas (55 archivos usan `vitest-axe`) |
| `npx vitest run src/styles/contraste.test.ts` | 8/8 (contraste de tokens en cuatro modos de color) |
| `npx vitest run src/components/ui/DesignSystem.test.tsx` | 14/14 |
| `npm run build` | Correcto |

## 3. Resultados en el sistema en ejecución

| Comprobación | Vistas | Resultado |
|---|---|---|
| Un único `<main>` | Todas | Cumple (1 en cada vista) |
| Encabezados | Todas | Un `h1` por vista y ningún salto de nivel |
| Enlace «Saltar al contenido principal» | Todas | Es el primer elemento con Tab; con Enter el foco pasa a `main#main-content` |
| Orden de tabulación | Peticiones (escritorio) | Saltar al contenido → Contraer menú → Inicio → Mi trámite → Documentos → Notificaciones (orden visual) |
| Foco visible | Todas (6 primeros elementos con Tab) | `:focus-visible` activo con contorno sólido de 2 px en todos |
| Diálogo «Cargar documento» por teclado | Escritorio y móvil | Se abre con Enter; foco inicial en «Cerrar»; 12 pulsaciones de Tab quedan dentro del diálogo; Escape lo cierra y el foco vuelve a «Cargar documento: Récord académico legalizado» |
| Nombre del diálogo | Escritorio y móvil | `aria-labelledby` → «Cargar documento» |
| Botones y enlaces sin nombre accesible | Todas | 0 |
| Campos sin etiqueta | Todas | 0 (el `input type=file` está oculto con `aria-hidden` y `tabIndex=-1`; se opera con el botón «Seleccionar archivo») |
| Mensaje de error | Diálogo con un PDF de 11 MB | «El archivo debe pesar como máximo 10 MB.» con `role="alert"`, enlazado al botón «Seleccionar archivo» por `aria-describedby`; «Cargar documento» queda deshabilitado |
| Desplazamiento horizontal | Todas, en 1440, 390 y 320 px | Ninguno (`scrollWidth` ≤ ancho de la ventana) |
| Adaptación móvil | Peticiones y panel | Barra lateral sustituida por el botón de menú; elementos de la lista en tarjetas; diálogo a todo el ancho |
| Tamaño de objetivos táctiles (390 px, táctil) | Peticiones, panel del estudiante, panel del administrador | Botones ≥ 44 px. Enlaces de texto de 32 px (migas, «Ver mi trámite», «Ver listado»); enlaces de expediente de «Atención prioritaria» del administrador de **21 px** de alto |
| axe-core | 8 ejecuciones | 24 a 30 reglas aprobadas por vista; 1 regla con incidencias (ver §4); `color-contrast` queda «incompleta» sobre las superficies translúcidas |

Resultados en bruto: `docs/ape-07/accesibilidad-resultados/*.json`.

## 4. Hallazgos y limitaciones

| # | Hallazgo | Criterio | Gravedad | Propuesta |
|---|---|---|---|---|
| A-1 | El botón del menú de usuario tiene `aria-label="Menú de usuario: <nombre>, <rol>"`, que no empieza por el texto visible; en el administrador también el botón «Buscar…» (`aria-label="Buscar secciones y expedientes"`) | 2.5.3 Etiqueta en el nombre (A) | Media | Comenzar el nombre accesible con el texto visible (p. ej. «Estudiante Prueba, Estudiante: menú de usuario») |
| A-2 | La etiqueta visible «Documento PDF» y la pista «Solo archivos PDF de hasta 10 MB.» no están asociadas programáticamente al botón «Seleccionar archivo» | 1.3.1 / 3.3.2 (A) | Baja | Añadir el `id` de la etiqueta y de la pista a `aria-describedby` del botón |
| A-3 | Enlaces de expediente de «Atención prioritaria» (administrador) de 21 px de alto | 2.5.8 Tamaño del objetivo, mínimo (AA) | Baja | Probablemente se acogen a la excepción de espaciado (filas separadas), pero no se verificó; ampliar el área táctil a 24 px o más |
| A-4 | Enlaces de texto de 32 px en móvil, por debajo de los 44 px del acuerdo interno (`docs/design.md` §3.2), aunque por encima del mínimo de 24 px de WCAG 2.2 | Acuerdo interno | Baja | Extender el acuerdo de 44 px también a los enlaces de acción en tarjetas |
| A-5 | `color-contrast` no se puede calcular automáticamente sobre las capas de vidrio | 1.4.3 | — | El contraste de los tokens se verifica en `contraste.test.ts` (8/8); queda pendiente una revisión manual sobre el fondo real |
| A-6 | En «Peticiones documentales» se muestra el código interno `RESPONSABLE_DEPENDENCIA` (rol retirado en la fase RR) como responsable de trámite | Consistencia / lenguaje claro | Media | Dar una etiqueta legible a esa dependencia en `lib/estados.ts` (`nombreRol`) |
| A-7 | `GET /api/v1/notificaciones/` responde 500 (`FieldError: Cannot resolve keyword 'carrera_id'`) para SECRETARIA_CARRERA con carrera asignada; la interfaz lo muestra correctamente con `ErrorState` y «Reintentar» | Backend (fuera del alcance del APE) | Alta para el rol | Registrar para el backend; no se modificó |

## 5. Conclusión

Las comprobaciones básicas de teclado, foco visible, estructura de encabezados, nombres accesibles, asociación de errores, adaptación a 390 y 320 px y contraste de tokens se superaron en las vistas revisadas. Los hallazgos A-1 a A-6 son correcciones acotadas del frontend que quedan propuestas; A-7 es un defecto del backend. No se declara conformidad con WCAG 2.2.
