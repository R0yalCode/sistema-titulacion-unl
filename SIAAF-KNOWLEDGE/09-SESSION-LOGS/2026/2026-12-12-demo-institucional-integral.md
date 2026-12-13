---
system: SGT-SIAAF
type: session-log
date: 2026-12-12
agent: claude-code
branch: feat/demo-institucional-integral
commits: [df06321, 8bbcc06, 4f65759, ce8cc26, fc19ac0, cf4dff2, cd99c91, 9c91f55, 363c924]
---

# Sesión 2026-12-12 — Demostración institucional integral

Mensajería, notificaciones, Secretaría, lectura de documentos y dataset con identidades propias. Alcance, pruebas, limitaciones y correspondencia commit ↔ tarea ↔ integrante: `docs/testing/DEMO_INSTITUCIONAL_INTEGRAL.md`.

## Decisiones del responsable (R0yalCode)

- Mensajería abierta entre todos los usuarios activos, sin límite de facultad, carrera o jerarquía; solo la leen sus dos participantes ([[DECISIONS_LOG]], DK-016).
- Abogado, Analista y Decano abren los PDF de su ámbito.
- Sustituir las cuentas del dataset por identidades naturales y conservar `admin`.
- Reparto DI-1 a DI-10 (dos commits por integrante), en modalidad centralizada (DK-010, RG-001).
- No integrar ni publicar sin su revisión.

## Decisión técnica

Las identidades viven en un archivo local y no en Git, porque el repositorio es público (criterio del 2026-11-23).
