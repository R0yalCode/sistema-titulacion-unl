---
system: SGT-SIAAF
type: session-log
date: 2026-12-08
agent: claude-code
branch: feat/microanimaciones-archivos
commits: [ce90943, ff9c786, 83f8919, a56ff0e]
---

# Sesión 2026-12-08 — Microanimaciones de carga y eliminación de archivos

## Objetivo

Microanimación de carga con progreso real y trituradora para quitar archivos, en los tres formularios de subida. Plan y diseño: `docs/frontend/PLAN_MICROANIMACIONES_ARCHIVOS_DK010.md`.

## Autorizaciones del responsable (R0yalCode), 2026-12-08

- Reparto M1–M5 aprobado, en modalidad centralizada (DK-010, RG-001), con prioridad para 7777-C y JJOC3S.
- T2: se autoriza diseñar una eliminación real en el backend, con **aprobación adicional del diseño** antes de tocar código del backend (plan §7). No se tocó el backend.
- No autorizado: merge en `develop`, `main`, migraciones, O1–O8, reconstruir el backend o modificar datos persistentes.

## Correspondencia commit ↔ tarea ↔ integrante

| Tarea | Responsable (autor Git) | Commit |
|---|---|---|
| M1 Subida con progreso real | JJOC3S | `ce90943` |
| M2 Animación de carga | 7777-C | `ff9c786` |
| M3 Trituradora y «Quitar archivo» | 7777-C | `83f8919` |
| M4 Integración en V-05, V-04 y V-08 | JJOC3S | `a56ff0e` |
| M5 Plan, bitácora y estado | R0yalCode | commit de esta bitácora |

Committer de todos los commits: R0yalCode.

## Verificaciones

- `npm run lint`, `typecheck` y `build` sin errores; suite 762/762 en tres ejecuciones consecutivas (antes del ciclo, 719).
- Subida por red real contra un servidor HTTP local desechable (verificación temporal, no versionada): 2 KB y 9,5 MB recibidos completos, preflight CORS correcto, 413 normalizado.
- nginx de `:8000` reconstruido desde la rama (imagen `c98f5e43056e`; respaldo `sgt-siaaf-nginx:pre-microanimaciones`). Backend y base de datos sin cambios (mismos IDs y arranque; 37 PDF intactos).

## Incidencias y decisiones técnicas

- El `XMLHttpRequest` de jsdom aplica CORS (`fetch` en Node no): `vitest.config.ts` fija el origen de jsdom en `http://localhost:8000`, el mismo de la API, como en el despliegue real.
- React no recibe `animationend` en jsdom (lo asocia al nombre con prefijo): la trituradora usa un listener nativo más un respaldo de tiempo.
- Corrección colateral en V-08: al cerrar el modal de la declaratoria se descarta el memorando elegido (antes quedaba seleccionado aunque no se viera).
- jsdom solo emite un evento de progreso: el avance gradual se revisa en un navegador real.

## Pendientes

1. Revisión visual del responsable en `http://localhost:8000`.
2. Aprobación (o ajuste) del diseño del DELETE de documentos (plan §7) y de su reparto.
3. Autorización del merge de la rama en `develop`.
