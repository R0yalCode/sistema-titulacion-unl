# Reparto DK-010: accesibilidad global, navegación, perfil y asistente institucional (fase AX)

> **Estado (actualizado 2026-12-03, RF-6a):** AX-A…AX-D integradas en `develop`. AX-D, más su mejora visual (`4779142`), **sin servicio de IA conectado**. **INC-23 cerrada** el 2026-11-26 (`7df33f2` y `b68c543`, merge `6c9e12f`) tras la confirmación manual del responsable. **INC-24 sigue abierta.** AX-E es solo diseño y sigue pendiente.
>
> **AX-F se incorpora a la fase RF** (decisión del responsable, 2026-12-03): sus dos commits documentales se integraron en la rama RF-6a (`docs/rf-6-plan-y-cierre-ax-f`) y su cierre se documentará en RF-6b, solo después de verificar AX-A…AX-D e INC-24. Ver [`PLAN_REFACTORIZACION_RF_DK010.md`](PLAN_REFACTORIZACION_RF_DK010.md).
>
> **Estado anterior (2026-11-26, se conserva):** AX-A y AX-B integradas en `develop` y aceptadas en la revisión funcional del responsable, con la incidencia **INC-23** abierta (la lectura en voz alta no se reproduce). AX-C integrada (`d8bd4e0`). AX-D integrada (`36f3847`) **sin servicio de IA conectado**. AX-E (solo diseño) y el cierre de AX-F, pendientes. AX-F incluye este documento.
>
> **Modalidad:** centralizada (DK-010, enmiendas 2026-11-11 y 2026-11-12), autorizada expresamente por R0yalCode para esta fase el 2026-11-26, para todas las tareas AX-A…AX-F.
> La ejecución material es de Claude Code. El autor Git identifica al integrante responsable de la tarea, no a quien escribió el código; nunca se afirma que el integrante lo desarrolló personalmente.
> Committer de todos los bloques: R0yalCode.
> Línea de cada commit: `Modalidad: implementación centralizada (DK-010, enmienda 2026-11-11) · Tarea <ID> · responsable <Identificador>`.
>
> **Integración:** rama por rama, cada una con autorización expresa del responsable. No hay autorización global. `main` no se toca.

Origen de los criterios: DK-010 es la política de autoría y reparto, no una especificación funcional. Los requisitos de esta fase son los que el responsable describió el 2026-11-26 (accesibilidad, sidebar, menú de perfil, asistente con RAG local), además de RFF-011 y RNFF-001 de `specify.md` (WCAG 2.1 AA, axe sin errores críticos).

## Reparto (rotación respecto de LG y ER)

| Tarea | Responsable | En LG / ER | Rama |
|---|---|---|---|
| AX-A Accesibilidad global | JuanCalopinoo | Panel del estudiante / recuperación en vistas | `feat/ax-a-accesibilidad-global` (integrada y eliminada) |
| AX-B Control superior del sidebar | R0yalCode | Paneles y documentación / integración | `feat/ax-b-sidebar-control-superior` (integrada y eliminada) |
| AX-C Menú desplegable de perfil | Dan1el17 | Shell / arquitectura base | `feat/ax-c-menu-perfil` |
| AX-D Interfaz del asistente | JJOC3S | Componentes / router y autenticación | `feat/ax-d-asistente-ui` |
| AX-E Diseño técnico RAG (sin implementación) | R0yalCode | — | se crea al iniciarla |
| AX-F Integración, regresión y documentación | 7777-C | Tokens / diseño visual | `test/ax-f-integracion-regresion` |

## Correspondencia tarea ↔ responsable ↔ commit

| Tarea | Responsable | Commit | Merge en `develop` | CI y Security del merge |
|---|---|---|---|---|
| AX-A | JuanCalopinoo | `8caa4b4` | `925a962` | correctos (frontend 627/627, backend 1263 + 26 omitidas, PostgreSQL 51, OpenAPI; safety, bandit y gitleaks) |
| AX-B | R0yalCode | `62240de` | `b1f4f10` | correctos (frontend 633/633, backend 1263 + 26 omitidas, PostgreSQL 51, OpenAPI; safety, bandit y gitleaks) |
| AX-F (documentación de la revisión) | 7777-C | `2ef4354` | `5797329` | correctos (7 jobs) |
| AX-C | Dan1el17 | `d294c89` | `d8bd4e0` | correctos (frontend 652/652, backend 1263 + 26 omitidas, PostgreSQL 51, OpenAPI; safety sin vulnerabilidades, bandit, gitleaks sin fugas) |
| AX-F (registro de AX-C e intermitencia) | 7777-C | `429689e` | integrado en la rama RF-6a; pendiente de su merge en `develop` | se verifica al integrar RF-6a |
| AX-D | JJOC3S | `7af5a80` | `36f3847` | correctos (frontend 689/689, backend 1263 + 26 omitidas, PostgreSQL 51, OpenAPI; safety sin vulnerabilidades, bandit sin incidencias, gitleaks sin fugas) |
| AX-F (estado del asistente y capturas) | 7777-C | `51459a5` | integrado en la rama RF-6a; pendiente de su merge en `develop` | se verifica al integrar RF-6a |
| AX-D (mejora visual y responsive del asistente) | JJOC3S | `5839be3` | `4779142` | correctos (CI y Security Checks en GitHub) |
| INC-23 (corrección de la lectura en voz alta) | JuanCalopinoo | `7df33f2` y `b68c543` (documentación) | `6c9e12f` | correctos (CI y Security Checks en GitHub) |

## Revisión funcional del responsable (2026-11-26)

R0yalCode revisó AX-A y AX-B en su entorno local (`http://localhost:8000`; imagen nginx reconstruida desde `develop` `b1f4f10`; respaldo de la anterior `sgt-siaaf-nginx:pre-accesibilidad`).

- **Aceptado:** todas las herramientas de AX-A (tamaño de texto, modos de color, enlaces subrayados, fuente legible, velocidad de lectura, detener y restablecer; panel, teclado, cierre y persistencia) y todo AX-B (control junto al logo, tooltip, estados expandido y contraído, persistencia y navegación).
- **No aceptado:** «Leer página» no reproduce el contenido en su navegador → **INC-23, abierta**. La lectura en voz alta **no se considera funcional** y AX-A **no está cerrada del todo**.

## Incidencias y observaciones

| ID | Tarea | Descripción | Estado |
|---|---|---|---|
| **INC-23** | AX-A | «Leer página» no produce voz en el navegador del responsable. Las 27 pruebas de AX-A validan la lectura con un `speechSynthesis` **simulado**, porque jsdom no lo implementa, y las capturas automatizadas no pueden reproducir audio: la reproducción real **nunca se validó con éxito**. | **Cerrada (2026-11-26)** tras la confirmación manual del responsable. Causa verificada: Brave en Linux sin `--enable-speech-dispatcher` no tiene voces (`synthesis-failed`) y la aplicación lo ocultaba. Corrección: motor `features/accesibilidad/motorLectura.ts` con estado real y errores comprensibles (`7df33f2`, merge `6c9e12f`). Un cambio en el motor exige una nueva verificación manual con audio. |
| **INC-24** | AX-A | En ≤480 px el botón de accesibilidad tapa el inicio del pie del login. La reserva de espacio (`#main-content::after`) no se aplica a las vistas públicas, que no usan ese contenedor. Detectado en las capturas automatizadas. | Abierta, para AX-F o una corrección de AX-A. |
| Obs. AX-01 | AX-A/AX-B | Con el sidebar contraído en escritorio, el botón y el panel de accesibilidad se colocan según el ancho expandido (unos 190 px de hueco). No tapan nada. | Observación menor para AX-F. |

**Hipótesis iniciales de INC-23** (registro histórico; la causa real fue la 1, en Brave; ver la fila de INC-23):

1. El navegador o el sistema no tienen voces instaladas (`speechSynthesis.getVoices()` vacío). En Chrome para Linux, la síntesis depende de `speech-dispatcher`.
2. `getVoices()` se carga de forma asíncrona (`voiceschanged`) y la primera llamada devuelve una lista vacía.
3. Llamar a `speak()` justo después de `cancel()` descarta la cola en algunas versiones de Chrome.
4. Fragmentación o idioma (`lang`) que el motor no admite.

## Estado del asistente (AX-D) y alcance de las capturas

- **El servicio real de IA no está conectado.** No existe ningún endpoint del asistente en el backend (`openapi.yaml`). La única implementación del cliente es `clienteNoDisponible`, que no hace peticiones de red:
  - las preguntas escritas muestran «El asistente con IA aún no está disponible» con un reintento real;
  - las consultas normativas remiten a los canales oficiales;
  - solo responden las preguntas frecuentes configuradas, que tratan del uso del sistema.
  La interfaz de respuesta con fuentes solo se ha probado con un cliente simulado dentro de las pruebas. Ollama, embeddings, pgvector y RAG corresponden a AX-E (solo diseño, sin implementación autorizada).
- **Mascota provisional:** `mascota-404.png` sin modificar (DEC-18).
- **Las capturas de AX-A…AX-D son automatizadas** (Chrome headless con `--screenshot` o CDP, y el arnés de fixtures no versionado), **no una inspección manual**:
  - Las de `--screenshot` con tiempo virtual pueden mostrar animaciones a medias; se confirmaron por CDP en tiempo real.
  - La única revisión manual registrada es la del responsable sobre AX-A y AX-B (2026-11-26).
  - AX-C y AX-D no tienen todavía revisión manual.
- **Incidencias:** INC-23 («Leer página» no reproduce voz) **cerrada** el 2026-11-26. INC-24 (el botón de accesibilidad tapa el pie del login en ≤480 px) **abierta**: su corrección está asignada a RF-3.

## Pendiente para el cierre de AX-F

AX-F se gestiona dentro de RF-6 (decisión del responsable, 2026-12-03).

1. ~~Renumerar la entrada **DEC-17 duplicada** de `clarify.md`.~~ **Resuelto en RF-6a:** se separó en **DEC-17A** (carrera, 2026-11-22) y **DEC-17B** (página 401, 2026-11-24), con nota explicativa en `clarify.md`. Las bitácoras históricas no se reescribieron.
2. Revisar la documentación de AX-A, AX-B, AX-C y AX-D (bóveda, `CLAUDE.md`, guía y Design System). Pendiente (RF-6b).
3. Verificar INC-24 corregida (RF-3) y la observación AX-01. Pendiente (RF-6b).
4. Regresión final (suite ×3, regresiones dirigidas y capturas) y documentación del cierre de AX-F solo con todo comprobado. Pendiente (RF-6b).

## Intermitencia conocida de la suite frontend (no atribuible a AX-C)

`src/app/router.errores.test.tsx` › «un 403 de la API se muestra en la vista…» falla de forma esporádica por tiempo de espera (`findByRole`, 1 s por defecto, con rutas perezosas y la máquina cargada).

- Falló en `develop` limpio antes de la fase AX: rescate del 2026-11-26, HEAD de la rama sin cambios de código.
- En AX-C falló 1 vez en una ejecución intermedia y pasó 5 de 5 aislada.
- La prueba usa `AppLayout` con rol `SECRETARIO_ABOGADO`, donde `useNombreVisible` no hace peticiones nuevas. No es una regresión de AX-C.
- Se conserva como deuda: [[REGRESSION_TESTS]], en la línea de la intermitencia ya registrada desde el 2026-11-11.

## Dependencias e integración

`AX-A ∥ AX-B → AX-C → AX-D → AX-F`. AX-E es independiente.

- **AX-C** modifica `AppShell.tsx` (zona del perfil y pie del sidebar). Empieza después de que AX-B esté en `develop` (cumplido: base `b1f4f10`).
- **AX-D** se monta en `app/App.tsx`. Empieza después de AX-A (cumplido).
- Antes de cada tarea, la rama integra `develop` (avance rápido, sin pérdida de commits).

## Verificación usada en cada bloque

`npm run lint`, `npm run typecheck`, `npm run build` y `npm run test` (×3, por la intermitencia conocida de las pruebas de rutas). Capturas automatizadas con Chrome headless y el arnés de fixtures no versionado (respaldo en `~/Respaldos/sgt-siaaf/2026-11-26_162654-rescate-fase0/arnes-visual/`). Las capturas **no** equivalen a una inspección manual.
