---
system: SGT-SIAAF
type: session-log
date: 2026-12-03
agent: claude-code
branch: feat/rf-1-color-semantico-glass
commits: [fc94bc3, e63a3d2, 83af949, 8e6623a, 3e796a6]
---

# Sesión 2026-12-03 — RF-1: color semántico, tríada de estados y Liquid Glass

## Objetivo

Implementar RF-1 de la fase RF (DEC-19): unificar el color semántico con la tríada fondo/borde/texto, cumplir WCAG 2.2 AA, unificar los estados del portal ADMIN sin perder su identidad y aplicar Liquid Glass de forma coherente. Sin cambios en la lógica de negocio, los contratos API ni las rutas.

## Modalidad y autoría (DK-010)

- Implementación centralizada (DK-010, enmienda 2026-11-11): la ejecución material corresponde a Claude Code.
- Tarea RF-1 asignada por R0yalCode a **JJOC3S** (DEC-19, 2026-12-03). Autor Git: `JJOC3S <jimmy.ontaneda@unl.edu.ec>`; committer: R0yalCode.
- Cada commit incluye la línea `Modalidad: implementación centralizada (DK-010, enmienda 2026-11-11) · Tarea RF-1 · responsable JJOC3S`.

| Commit | Tarea | Responsable | Contenido |
|---|---|---|---|
| `fc94bc3` | RF-1 | JJOC3S | Alias heredados sustituidos por tokens semánticos en 12 archivos, sin cambio visual |
| `e63a3d2` | RF-1 | JJOC3S | Tríada por estado, `--color-border-control` (`--gray-450`), tokens de capa y de marca; el ADMIN deja de redefinir los estados; alto contraste |
| `83af949` | RF-1 | JJOC3S | Capas flotantes (modal, búsqueda, menú de perfil, asistente, panel de accesibilidad, toasts) y colores sobre la marca convertidos en tokens |
| `8e6623a` | RF-1 | JJOC3S | Prueba automática de contraste `contraste.test.ts` y `DESIGN_SYSTEM.md` |
| `3e796a6` | Integración | R0yalCode | Merge `--no-ff` en `develop` (padres `49b346d` y `8e6623a`) |

## Decisiones de diseño

- **Tríada por estado** (`bg-soft`, `bg`, `border`, `text`, `solid`) para success, warning, danger, info y neutral. Contenedores (alertas, toasts) con `bg-soft`; chips e indicadores con `bg`.
- **ADMIN:** conserva la marca (sidebar slate, primario, acento) y usa los mismos estados que el resto del frontend. Una prueba impide que vuelvan a redefinirse.
- **Glass:** las capas con texto o controles usan superficie sólida, borde y sombra de vidrio y scrim desenfocado (con reinicio en `prefers-reduced-transparency`); las piezas de layout (hero, KPI, ActionCard, panel de error) y los lanzadores flotantes mantienen el vidrio translúcido; tablas y formularios siguen sólidos. El panel de accesibilidad pasa de translúcido a sólido.
- **Literales permitidos:** sombras y brillos, degradados y máscaras decorativas, fidelidad al SAC en el login y la landing, y el fallback `@supports` de la barra superior.

## Contrastes calculados (WCAG 2.x, compuestos sobre su fondo real)

| Estado | Texto / fondo suave | Texto / chip | Borde (mínimo en 9 superficies) |
|---|---|---|---|
| success | 7,29 | 6,78 | 3,87 |
| warning | 6,84 | 5,69 | 3,07 |
| danger | 7,60 | 6,80 | 3,75 |
| info | 8,01 | 7,15 | 3,85 |
| neutral | 7,22 | 6,10 | 3,18 |

Borde de los controles: 2,69 → 3,45:1. Texto sobre la marca: navy 11,07, ADMIN 9,45, parte más clara del hero 5,02. Texto inverso sobre el ítem activo: navy 8,82, ADMIN 7,41.

## Validación

- Local: lint, typecheck y build correctos; vitest 718/718 ×3 (98 archivos). `contraste.test.ts` falla a propósito con el borde anterior (2,69:1).
- Capturas con el arnés de fixtures (el login real requiere 2FA): modo general, ADMIN, alto contraste, fondo claro, colores forzados, transparencia reducida y 375 px.
- Draft PR #34: CI y Security correctos (ejecuciones 47215006484 y 47215006614).
- Revisión visual del responsable en `:8000` (nginx reconstruido desde RF-1; respaldo `sgt-siaaf-nginx:pre-rf-1`; backend y base de datos sin tocar).
- Merge `3e796a6` en `develop`, publicado con un push normal; árbol idéntico al de `8e6623a`. CI y Security sobre el merge: correctos (ejecuciones 47234073841 y 47234073689): frontend 718/718, backend 1263 + 26 omitidas, PostgreSQL 51, OpenAPI; safety 0 vulnerabilidades, bandit y gitleaks sin fugas.
- PR #34: GitHub lo marcó como «merged» de forma automática al llegar sus commits a `develop`, igual que el #33. No hubo una segunda fusión.

## Notas de la bóveda actualizadas

[[CURRENT_STATE]] y [[REGRESSION_TESTS]]; fuera de la bóveda, `CLAUDE.md` y `docs/frontend/PLAN_REFACTORIZACION_RF_DK010.md`.

## Pendientes

- **Hallazgo para RF-3 (anterior a RF-1):** en el ADMIN el botón de accesibilidad pisa el borde del sidebar, porque `--fab-left` usa el ancho base de 264 px y no los 296 px de siaaf-modern.
- La rama `feat/rf-1-color-semantico-glass` y su worktree se conservan hasta que se autorice su limpieza (regla 7).
- RF-2…RF-5 y RF-6b sin iniciar; cada una requiere autorización. AX-F sigue pendiente de cierre.
- `main` sigue en `d04094e`.
