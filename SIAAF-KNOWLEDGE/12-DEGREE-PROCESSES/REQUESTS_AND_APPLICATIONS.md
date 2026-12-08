---
system: SGT-SIAAF
type: process
area: peticiones
status: verified
source: verified-code + specify-001
last_verified: 2026-11-11
---

# Peticiones documentales y solicitudes

**Código:** `backend/src/apps/peticiones/` · **Frontend:** V-05/V-06 (stubs) y `features/expediente/PeticionesSection.tsx` (V-04).

## Requisitos base (migraciones `peticiones/0002_catalogo_base_art235.py` y `0004_opcion_a_dependencia_emisora.py`)

La columna indica el **responsable de trámite** en el sistema (`rol_emisor_sugerido`), no quién emite institucionalmente el certificado.

| Código | Nombre | Responsable de trámite |
|---|---|---|
| `ART235-01-RECORD-ACADEMICO` | Récord académico legalizado | SECRETARIA_CARRERA |
| `ART235-02-PRACTICAS-VINCULACION` | Certificado de prácticas o vinculación | SECRETARIA_CARRERA |
| `ART235-03-IDIOMA-B1` | Certificado de idioma nivel B1 | SECRETARIA_CARRERA |
| `ART235-04-DIRECTOR-TRABAJO` | Certificado del director de trabajo | DIRECTOR_CARRERA |
| `ART235-05-TESORERIA` | Certificado de no adeudar (Tesorería) | SECRETARIA_CARRERA |

## Ciclo de una petición

`PENDIENTE` → (`POST /peticiones/{id}/solicitar-emision/`, estudiante) `SOLICITADO` → (`POST /peticiones/{id}/documento/`) `CARGADO` → (evaluación de checklist) `VERIFICADO` | `OBSERVADO` → (subsanación: versión N+1) … `LEGALIZADO` existe en el enum.

Reglas: sin correo (notificación in-app, DEC-01 de la spec 001); PDF ≤ 10 MB con `%PDF-` (RN-009); versionado sin borrado (RN-011); carga limitada a 10/h (`document_upload`).

## Hallazgo verificado

**Resuelto 2026-12-07 (DK-015).** Antes, 3 de los 5 requisitos tenían como emisor a `RESPONSABLE_DEPENDENCIA`, sin permisos en `RBAC_MATRIX` ([[PERMISSIONS_ROLES]]); la migración `0004_opcion_a_dependencia_emisora` los asignó a la Secretaría de Carrera (DEC-02, Opción A), que ahora recibe la solicitud de emisión de su carrera y puede cargar el PDF.

> Situación anterior (registro): esas dependencias no podían cargar su documento por la API; solo podían hacerlo el estudiante (SCOPE_OWN, DEC-02 de la spec 001: "carga por Opción A, estudiante/secretaría según regla") o el ADMINISTRADOR. Encajaba con VULN-006 / SEC-06.

## Pendientes

- BE-02: no existe `GET /peticiones/{id}/` ni el listado de documentos (V-06 lo necesita).
- V-05/V-06 sin implementar (FE-T501…T605).

## Relacionado

[[DEGREE_PROCESS_OVERVIEW]] · [[DOCUMENT_MANAGEMENT]] · [[API_CONTRACTS]]
