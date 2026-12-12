---
system: SGT-SIAAF
type: session-log
date: 2026-12-12
agent: claude-code
branch: feat/dataset-institucional
commits: [78597a1, 9f9462b, 588a815, ec4fbf8]
---

# Sesión 2026-12-12 — Dataset institucional de pruebas

Sustitución de los datos de prueba de `:8000` por 25 cuentas en tres escenarios por rol, con documentos completos. Detalle, pruebas, limitaciones y procedimientos: `docs/testing/DATASET_PRUEBAS_INSTITUCIONAL.md`.

## Decisiones del responsable (R0yalCode)

- Autorizó retirar las cuentas de prueba de `:8000` (incluidas las 11 `RESPONSABLE_DEPENDENCIA`), conservar `admin` y aplicar las migraciones pendientes. Sustituye a la negativa del 2026-12-11.
- Tres cuentas principales por rol y estudiantes adicionales solo para alimentar los flujos; sin titulares sin rol ni cambios en las reglas de negocio.
- El 2FA lo registra el responsable desde cero.
- Reparto DS-1 a DS-5 en la sección 13 del documento (DK-010, RG-001).
