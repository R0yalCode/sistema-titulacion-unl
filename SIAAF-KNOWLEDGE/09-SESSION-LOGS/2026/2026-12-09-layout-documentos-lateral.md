---
system: SGT-SIAAF
type: session-log
date: 2026-12-09
agent: claude-code
branch: feat/layout-documentos-lateral
commits: [62a424f, e213495, 872efa0, d88fb1a]
---

# Sesión 2026-12-09 — Carga y revisión de documentos en dos columnas

## Objetivo

Reorganizar la carga y la vista previa en V-05, V-04 y V-08 (carga a la izquierda, revisión a la derecha, aviso y casilla bajo el visor) y confirmar antes de quitar un archivo. Plan: `docs/frontend/PLAN_LAYOUT_DOCUMENTOS_LATERAL_DK010.md`.

## Decisiones del responsable (R0yalCode), 2026-12-09

- **Reparto:** L1 JJOC3S, L2 7777-C, L3 Dan1el17, L4 JuanCalopinoo, L5 R0yalCode, un commit cada uno. Lo propuso el propio responsable en la solicitud. Modalidad centralizada (DK-010, RG-001).
- **Rama:** `feat/layout-documentos-lateral` desde `develop` `e6e37c4`, publicada sin merge.
- **No autorizado:**
  - merge en `develop` o `main`;
  - cambios en el backend, la base de datos o las migraciones;
  - las operaciones O1–O8;
  - eliminar documentos enviados;
  - borrar ramas o worktrees.

## Correspondencia commit ↔ tarea ↔ integrante

| Tarea | Responsable (autor Git) | Commit |
|---|---|---|
| L1 Dos columnas y V-05 | JJOC3S | `62a424f` |
| L2 Confirmación al quitar | 7777-C | `e213495` |
| L3 Integración en V-04 | Dan1el17 | `872efa0` |
| L4 V-08, accesibilidad y responsive | JuanCalopinoo | `d88fb1a` |
| L5 Integración final y documentación | R0yalCode | commit de esta bitácora |

Implementación centralizada: la ejecutó la herramienta de asistencia, con R0yalCode como committer. El autor Git es el integrante responsable de la tarea.

## Hallazgos de la verificación en navegador (corregidos en L5)

- **Aviso fuera de la vista.** En escritorio (1440×900 y 1280×720), el aviso y la casilla quedaban por debajo del área visible del modal. Corrección: en dos columnas se anclan al pie del área visible (`position: sticky`) y el lienzo es algo más bajo. En una columna no se anclan, porque en un teléfono taparían el visor.
- **Desplazamiento horizontal en V-04.** En teléfono, «Ajustar al ancho» quedaba limitado al 50 % y la página desbordaba. Corrección: el ajuste puede bajar hasta el 25 %; el zoom manual sigue entre el 50 % y el 300 %.
- **Diálogos anidados.** Con la confirmación dentro del modal de carga, Escape cerraba ambos y descartaba el archivo. Corrección en L2: pila de diálogos en `Modal`.

## Pruebas

- Lint, typecheck y build en verde.
- Suite completa 812/812 (dos ejecuciones).
- `router.errores.test.tsx` («un 403…») es intermitente por tiempo con la máquina cargada. También falla en `develop` sin cambios: no lo causa esta rama.
- Navegador real por CDP en cuatro tamaños y los tres formularios: resultados en el plan, §4.

## Pendientes

- Merge en `develop`, solo con autorización expresa.
- Nginx de `:8000` reconstruido desde esta rama para revisarla. El backend y la base de datos no se tocaron.
