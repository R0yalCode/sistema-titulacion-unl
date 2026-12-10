# APE 07 — Design System, prototipado y estructura arquitectónica frontend

Artefactos de la práctica APE 07 (Desarrollo Basado en Plataformas) sobre SGT-SIAAF. Rama: `docs/ape07-design-system`.

| Artefacto | Ubicación | Contenido |
|---|---|---|
| Design System | [`../design.md`](../design.md) | Acuerdos de los cuatro temas de la ACD 7, marcados [Vigente] o [Propuesto APE 07] |
| User flow | [`user-flow/`](user-flow/) | «Cargar un documento de titulación»: ficha, pasos y `user_flow.png` |
| Prototipo | [`prototipo/`](prototipo/) | Dos estados conectados (listado → diálogo con error) en escritorio y móvil |
| Evidencias de ejecución | [`evidencias/`](evidencias/) | Capturas reales: carga de documentos y panel del estudiante (escritorio y móvil), tres vistas por rol y estados de error |
| Accesibilidad | [`accesibilidad.md`](accesibilidad.md) | Comprobaciones ejecutadas, resultados y hallazgos A-1…A-7 |
| Trazabilidad | [`trazabilidad.md`](trazabilidad.md) | Feature → Interfaz → Componente → Servicio → API |

## Estructura frontend y componente reutilizable

- Estructura real (React 19 + TypeScript + Vite) y correspondencia con la organización por features que propone el enunciado: `design.md` §4.2 y §4.3.
- Layout reutilizable ejecutable: `frontend/src/components/layout/AppShell.tsx`, usado por `StudentLayout` y `AppLayout` (`design.md` §4.6). Las capturas de `evidencias/roles/` muestran el mismo shell con la navegación propia de cada rol.

## Reparto (DK-010, modalidad centralizada, RG-001)

| Tarea | Responsable | Commit |
|---|---|---|
| APE07-1 Base de `design.md` | R0yalCode | `ab50cba` |
| APE07-2 Tema 1, diseño centrado en el usuario | JuanCalopinoo | `9fd21d2` |
| APE07-3 Tema 2, identidad visual y componentes | 7777-C | `363c6d5` |
| APE07-4 Tema 3, responsivo, accesibilidad y calidad | Dan1el17 | `80c8076` |
| APE07-5 Tema 4, arquitectura frontend | JJOC3S | `3bd410a` |
| APE07-6 User flow | JuanCalopinoo | `c1e90cf` |
| APE07-7 Prototipo | 7777-C | `c89f59e` |
| APE07-8 Revisión de accesibilidad | Dan1el17 | `c55ae2b` |
| APE07-9 Matriz de trazabilidad | JJOC3S | `87bf3c0` |
| APE07-10 Evidencias, índice e integración | R0yalCode | commit que añade este archivo |

En la modalidad centralizada, el autor de cada commit identifica al integrante responsable de la tarea, no a quien escribió el contenido.
