---
system: SGT-SIAAF
type: session-log
date: 2026-12-10
agent: claude-code
branch: docs/ape07-design-system
commits: [ab50cba, 9fd21d2, 363c6d5, 80c8076, 3bd410a, c1e90cf, c89f59e, 87bf3c0, c55ae2b]
---

# Sesión 2026-12-10 — APE 07: Design System (`docs/design.md`), user flow, prototipo y evidencias

## Objetivo

Entregables del APE 07 (Desarrollo Basado en Plataformas): `docs/design.md` con los cuatro temas de la ACD 7, user flow, prototipo de dos estados, capturas reales en escritorio y móvil, tres vistas por rol, revisión básica de accesibilidad y matriz de trazabilidad. Índice: `docs/ape-07/README.md`.

## Decisiones del responsable (R0yalCode), 2026-12-10

- **Reparto aprobado:** 10 tareas, dos por integrante (APE07-1…10). Modalidad centralizada por Claude Code (DK-010, enmiendas 2026-11-11 y 2026-11-12; RG-001). El autor Git identifica al responsable de la tarea; committer R0yalCode.
- **Rama:** `docs/ape07-design-system` desde `develop` `c56e0a8`, en el worktree `../sgt-siaaf-ape07`. Publicada; **sin merge** en `develop` ni en `main`.
- **Entorno de capturas:** aislado en `localhost:5180` (build de la rama + proxy a la API de `:8000`). Los contenedores de `:8000` no se modificaron, reiniciaron ni sustituyeron.
- **Cuentas:** tres cuentas ficticias nuevas autorizadas (`ape07_estudiante`, `ape07_secretaria`, `ape07_admin`; correos `sgtdemo.ape07.*@unl.edu.ec`), creadas con el mecanismo de los seeds; 2FA registrado por el flujo normal de la aplicación. Perfil MockSGA del estudiante con `seed_mock_sga --estudiantes ape07_estudiante`. Solicitud EXP-2026-0009 (borrador) creada desde la interfaz. No se subió ningún documento.

## Correspondencia commit ↔ tarea ↔ integrante

| Commit | Tarea | Responsable |
|---|---|---|
| `ab50cba` | APE07-1 base de design.md | R0yalCode |
| `9fd21d2` | APE07-2 tema 1 | JuanCalopinoo |
| `363c6d5` | APE07-3 tema 2 | 7777-C |
| `80c8076` | APE07-4 tema 3 | Dan1el17 |
| `3bd410a` | APE07-5 tema 4 | JJOC3S |
| `c1e90cf` | APE07-6 user flow | JuanCalopinoo |
| `c89f59e` | APE07-7 prototipo | 7777-C |
| `87bf3c0` | APE07-9 trazabilidad | JJOC3S |
| `c55ae2b` | APE07-8 accesibilidad | Dan1el17 |
| (este commit) | APE07-10 evidencias, índice, bitácora | R0yalCode |

## Verificaciones

- Frontend en la rama: lint y typecheck sin errores; `npm run test` 812/812 (107 archivos); build correcto.
- AppShell 6/6, StudentLayout 10/10, AppLayout 11/11, FileUpload 24/24, contraste 8/8, DesignSystem 14/14.
- Revisión de accesibilidad en el sistema en ejecución: `docs/ape-07/accesibilidad.md`.

## Hallazgos pendientes (no corregidos)

- A-1…A-6 (frontend): label-in-name del menú de usuario y la búsqueda; etiqueta y pista no asociadas al botón de archivo; enlaces de 21 y 32 px; contraste no calculable sobre vidrio; código `RESPONSABLE_DEPENDENCIA` visible en peticiones.
- A-7 (backend): `GET /api/v1/notificaciones/` → 500 `FieldError` (`carrera_id`) para SECRETARIA_CARRERA con carrera asignada.
- `docs/02-arquitectura/arquitectura-frontend.md` describe todavía F0–F1 (propuesta en `design.md` §4.7).
