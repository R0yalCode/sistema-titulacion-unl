---
system: SGT-SIAAF
type: session-log
date: 2026-12-07
agent: claude-code
branch: docs/rr-dk015-retirada-rol
commits: [e750d7f, 6af0145, 73aa297, 29515ce, a4eb2b2, 91cd122, b90637e]
---

# Sesión 2026-12-07 — Retirada de `RESPONSABLE_DEPENDENCIA` (fase RR, DK-015)

## Objetivo

Retirar `RESPONSABLE_DEPENDENCIA` del MVP y corregir la implementación para que respete DEC-02, Opción A (la Secretaría de Carrera tramita prácticas, idioma B1 y Tesorería). Auditoría, plan técnico, plan de ejecución e instrucciones en `docs/auditorias/` (RR-0).

## Autorizaciones del responsable (R0yalCode), 2026-12-07

- Retirada del rol y Opción A; decisiones D1 (Secretaría como responsable de trámite), D3 (sin respaldo fuera del ámbito; H-27), D4 («Responsable de trámite»), D5 (manifiesto externo con hash). D6 (`ART235-04`) queda fuera de alcance.
- Excepciones G1–G4: backend, dos migraciones nuevas por app, OpenAPI y nota de enmienda en la spec 001. **No** se autoriza modificar la constitución.
- Reparto RR-0…RR-6 aprobado (A1), RR-6 a JuanCalopinoo (A2), O-1 para RR-2 (A3).
- **Modalidad de ejecución:** el responsable indicó expresamente que Claude Code ejecute las tareas y genere los commits con `--author` del integrante asignado y R0yalCode como committer. Según `CLAUDE.md`, es la **modalidad centralizada** de DK-010; cada commit lleva la línea `Modalidad:`. El autor Git identifica al integrante **responsable** de la tarea, no a quien escribió el código: la ejecución material fue de Claude Code. RG-001 (vigente desde el 2026-12-07) es coherente con este procedimiento.
- No autorizado: eliminación física de cuentas o registros, `main`, etiquetas COSMOS, O1–O8 en `:8000` en esta etapa.

## Correspondencia commit ↔ tarea ↔ integrante

| Rama | Tarea | Responsable (autor Git) | Commit | Merge en `develop` |
|---|---|---|---|---|
| A `fix/rr-opcion-a-dependencia-emisora` | RR-1 pruebas de la Opción A | R0yalCode | `e750d7f` | `dc01db6` |
| A | RR-2 Opción A en datos y emisión | JuanCalopinoo | `6af0145` | `dc01db6` |
| B `feat/rr-baja-cuentas-datos-demo` | RR-4 comando de baja lógica | Dan1el17 | `73aa297` | `bd97073` |
| B | RR-4 seeds y dataset sin el rol | Dan1el17 | `29515ce` | `bd97073` |
| C `refactor/rr-retirar-rol-autorizacion` | RR-3 retirada del rol en la autorización | 7777-C | `a4eb2b2` | `24b05a1` |
| D `refactor/rr-frontend-responsable-tramite` | RR-5 frontend | JJOC3S | `91cd122` | `5813a5d` |
| E `docs/rr-dk015-retirada-rol` | RR-0 informes y planes | R0yalCode | `b90637e` | pendiente |
| E | RR-6 documentación (DK-015) | JuanCalopinoo | commit de esta bitácora | pendiente |

Committer de todos los commits: R0yalCode. Claude Code no figura como autor, committer ni coautor.

Sobre RR-2 (O-1): la implementación previa producida en la sesión del responsable se guardó como referencia privada (`~/Respaldos/sgt-siaaf/2026-12-07_rr-referencia-rr2/`) y no se reutilizó; RR-2 se implementó de nuevo en la rama A.

## Verificaciones

| Rama | Backend SQLite (`src/apps src/core tests`) | PostgreSQL 16 | Otras |
|---|---|---|---|
| A | 1284 passed | 207 passed (`tests` + peticiones) | RR-1 21/21; OpenAPI validado; `makemigrations --check` |
| B | 1293 passed | 279 passed (`tests` + authentication + entorno_pruebas) | OpenAPI sin cambios |
| C | 1297 passed | 915 passed; 8 fallos idénticos en `develop` (pruebas de índices escritas para SQLite, fuera del job de CI) | OpenAPI sin el valor del enum; `sqlmigrate` sin DDL |
| D | — | — | lint, typecheck y build; 719/719 en tres ejecuciones (una ejecución previa tuvo 5 fallos intermitentes que pasan en aislamiento) |

CI de GitHub en `develop`: verde tras A (`dc01db6`) y B (`bd97073`).

## Operaciones de entorno y repositorio

- **Respaldo de los 37 PDF de prueba** de la capa del contenedor `:8000` (todos del dataset `seed_sgt_siaaf`): `~/Respaldos/sgt-siaaf/2026-12-07_rr-fase0-media-contenedor/`. Hash individual igual al origen y a la BD (34 documentos) y restauración probada en un contenedor desechable.
- **A6:** integrada `docs/cierre-limpieza-ramas-2026-12-03` (`a0fe9ed`, merge `0c8c1e3`) y eliminada su rama y su worktree (DK-013).
- **A7:** inventario de 378 rutas del árbol principal. `docs/AA6/` (2 archivos sin otra copia) respaldado en `~/Respaldos/sgt-siaaf/2026-12-07_a7-inventario-arbol-principal/` y **no publicado** (autoría y datos personales sin aclarar). `git stash push -u` (`669cf40`): 378/378 rutas con hash idéntico; árbol limpio; se conservan el stash anterior y `refs/respaldo/*`.

## Incidencias

- Los correos de las cuentas del dataset original no se publican (repositorio público): en los informes RR-0 se sustituyeron por `cuenta-dataset-NN`.
- Un `git merge -F -` no se ejecutó (no admite la entrada estándar); no tuvo efectos y se repitió con un archivo de mensaje.
- `CLAUDE.md` (línea de estado sobre el rol) no se modifica en esta rama porque el responsable tiene cambios propios sin publicar en ese archivo (RG-001).

## Pendientes

1. Integrar la rama E en `develop`.
2. Operaciones O1–O8 en `:8000` (autorización específica): conteos y hashes, reconstrucción y restauración de los 37 PDF, manifiesto (simulación) para revisión, baja lógica de las 11 cuentas, `migrate` y verificación manual.
3. Limpieza de las ramas A–E y de sus worktrees tras verificarlas.
4. Decisión sobre la eliminación física de las 11 cuentas (no autorizada).
5. Análisis aparte de `ART235-04` (D6) y destino de `docs/AA6/`.
