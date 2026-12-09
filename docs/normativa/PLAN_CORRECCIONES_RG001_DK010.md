# Plan del ciclo de correcciones documentales de RG-001 (DK-010 centralizada)

**Rama:** `docs/rg-001-correcciones-documentales` (derivada de `develop` en `877e36a`)\
**Modalidad:** implementación centralizada (DK-010, enmienda 2026-11-11), con la autorización general de RG-001\
**Reparto aprobado por el responsable (R0yalCode):** 2026-12-08\
**Bitácora:** `SIAAF-KNOWLEDGE/09-SESSION-LOGS/2026/2026-12-08-correcciones-rg001.md`

## 1. Alcance

Correcciones documentales detectadas tras integrar RG-001 en `develop` (merge `877e36a`):

1. Espacios finales en la cabecera de RG-001 (`git diff --check`).
2. El Anexo A.2 de RG-001 describía la fase RR como ejecutada en modalidad ordinaria, aunque el responsable ordenó el mismo 2026-12-07 ejecutarla en modalidad centralizada.
3. `CLAUDE.md` seguía presentando «`RESPONSABLE_DEPENDENCIA` no tiene celdas RBAC» como hallazgo sin resolver, sin reflejar la fase RR (DK-015).
4. Registro del reparto del ciclo (este plan y la bitácora), exigido por DK-010 («Constancia obligatoria») y RG-001 §10.

Fuera de alcance: cambios de código, `main`, etiquetas COSMOS y la rama `feat/dashboard-estudiante`.

## 2. Reparto (RG-001 §11)

| Tarea | Integrante responsable (autor Git) | Archivos | Rama | Commits |
|---|---|---|---|---:|
| T1 Cabecera de RG-001 sin espacios finales | JJOC3S | `docs/normativa/REGLA_GENERAL_DISTRIBUCION_TRABAJO_Y_AUTORIA.md` (líneas 3–7) | `docs/rg-001-correcciones-documentales` | 1 |
| T2 Modalidad real de la fase RR en el Anexo A.2 | 7777-C | `docs/normativa/REGLA_GENERAL_DISTRIBUCION_TRABAJO_Y_AUTORIA.md` (Anexo A.2, fila «Modalidad») | `docs/rg-001-correcciones-documentales` | 1 |
| T3 Estado de `RESPONSABLE_DEPENDENCIA` tras la fase RR | Dan1el17 | `CLAUDE.md` | `docs/rg-001-correcciones-documentales` | 1 |
| T4 Plan y bitácora del ciclo | JuanCalopinoo | este plan, la bitácora y `SIAAF-KNOWLEDGE/00-CORE/CURRENT_STATE.md` | `docs/rg-001-correcciones-documentales` | 1 |
| Integración en `develop` (`--no-ff`) | R0yalCode (committer y merge) | — | `develop` | 0 (merge) |

Committer de todos los commits: R0yalCode. La ejecución material corresponde a la herramienta de asistencia, que no figura como autor, committer ni coautor. El autor Git identifica al integrante responsable de la tarea.

El alcance real admite cuatro tareas genuinas; R0yalCode no recibe un commit de implementación en este ciclo (Anexo A.2, «Ciclo pequeño»).

## 3. Dependencias

T1 y T2 modifican zonas distintas del mismo archivo y se aplicaron en orden (T1 → T2). T3 es independiente. T4 registra T1–T3 y va al final. La integración en `develop` exige T1–T4 completas.

## 4. Equilibrio de commits (RG-001 §5 y Anexo A.3)

Commits sin merges en `develop` desde la vigencia de RG-001 (2026-12-07), por integrante:

| Integrante | Antes del ciclo | Commits del ciclo | Tras el ciclo |
|---|---:|---:|---:|
| R0yalCode | 3 | 0 | 3 |
| Dan1el17 | 2 | 1 | 3 |
| JuanCalopinoo | 2 | 1 | 3 |
| 7777-C | 1 | 1 | 2 |
| JJOC3S | 1 | 1 | 2 |

Diferencia máxima tras el ciclo: 1 (cumple el ±1). En el próximo ciclo se priorizan 7777-C y JJOC3S.

## 5. Verificaciones previstas

- `git diff --check` sin errores frente a `develop`.
- Merge simulado (`git merge-tree`) sin conflictos.
- Hook `scripts/claude/rg001-session-start.sh` desde `frontend/` con salida por debajo de 10 000 caracteres.
- Tras el merge: `develop` local igual a `origin/develop` y `main` sin cambios.
