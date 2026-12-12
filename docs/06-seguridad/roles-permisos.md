---
title: "Seguridad — Roles y permisos"
---

# Matriz de roles y permisos

Fuente: `RBAC_MATRIX` (código) == literal 6.2 de `specs/001/specify.md` (verificado por prueba automatizada).

| Recurso × Método | EST | SEC.CARR | SEC.ABOG | ANALISTA | DECANO | DIR.CARR | RESP.DEP | ADMIN |
|---|---|---|---|---|---|---|---|---|
| auth/login y flujo MFA POST | público | público | público | público | público | público | público | público |
| expedientes POST | allow | — | — | — | — | — | — | allow |
| expedientes GET | own | carrera | facultad | facultad | facultad | carrera | — | allow |
| expedientes:enviar POST | own | — | — | — | — | — | — | — |
| peticiones POST | own | — | — | — | — | — | — | allow |
| peticiones:documento POST | own | asignado* | asignado | asignado | — | asignado* | — | allow |
| peticiones:documento GET | own | carrera | facultad | facultad | facultad | asignado* | — | allow |
| resoluciones:informe GET | — | — | facultad | facultad | facultad | — | — | allow |
| resoluciones:memorando GET | own | carrera | facultad | facultad | facultad | carrera | — | allow |
| checklist GET | — | — | facultad | facultad | — | — | — | allow |
| checklist PUT/PATCH | — | — | allow | borrador | — | — | — | allow |
| checklist POST (subsanar) | own | carrera | — | — | — | — | — | allow |
| expedientes:observar POST | — | — | allow | — | — | — | — | — |
| informes POST | — | — | allow | borrador | — | — | — | — |
| declaratorias POST/PUT/PATCH | — | — | — | — | allow | — | — | — |
| catalogos:requisitos POST/PUT | — | — | — | — | — | — | — | allow |
| mensajes GET/POST/PATCH | own | own | own | own | own | own | — | own |
| notificaciones GET/PATCH | own | carrera | facultad | facultad | facultad | carrera | — | allow |

`*` En la descarga de documentos el scope `asignado` permite a la dependencia emisora acceder a las peticiones dirigidas a su rol. `—` = celda vacía = **denegado**.

## Notas

- **Lectura de documentos (2026-12-12, autorizada por el responsable; cierra H-07):** quien revisa o decide lee todos los requisitos de los expedientes de su ámbito. Leer no concede cargar. El Director sigue limitado a lo asignado a su rol.
- **Resoluciones:** la Providencia 590 la leen quienes la elaboran y el Decano; el Memorando 162, además, sus destinatarios (DEC-04) y la Secretaría.
- La celda `catalogos:requisitos` no tiene endpoint aún (preparación futura).
- El Administrador tiene `allow` en todo recurso declarado, pero **no** omite el filtro de propiedad en notificaciones (siempre `own` en la práctica).
