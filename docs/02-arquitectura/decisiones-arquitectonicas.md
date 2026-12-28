---
title: "Decisiones"
---

# Decisiones

## Decisiones de arquitectura (ADR)

| ADR | Decisión | Consecuencia principal |
|---|---|---|
| [0001](../adr/0001-arquitectura-hexagonal-monolito-modular.md) | Arquitectura hexagonal sobre un monolito modular | El dominio se prueba sin HTTP ni base de datos; a cambio, cada módulo tiene más estructura |
| [0002](../adr/0002-stack-django-drf-postgresql.md) | Django, Django REST Framework y PostgreSQL 16 | Ecosistema maduro, transacciones y JSONB |
| [0003](../adr/0003-autenticacion-jwt-stateless.md) | JWT sin estado, emitido tras el segundo factor | El servidor no guarda sesiones; un token emitido no se puede revocar antes de caducar |
| [0009](../adr/0009-django-admin-consola-interna.md) | Django Admin como consola interna | Soporte y gestión de usuarios, no operación del trámite |
| [0010](../adr/0010-perfil-academico-puerto-y-mocksga.md) | Perfil académico detrás de un puerto, con MockSGA | El SGA real podrá sustituir a la simulación sin cambiar el frontend ni la creación de expedientes |

Los números 0004 a 0008 se reservaron en el plan técnico y no llegaron a redactarse como documentos propios.

## Decisiones del trámite

Definidas en las [clarificaciones de la especificación](../especificacion/001-tramite-titulacion/clarify.md).

| Decisión | Contenido |
|---|---|
| DEC-01 | Las notificaciones son internas; no se envían por correo |
| DEC-02 | Los certificados se cargan en el sistema (Opción A): los tramita la Secretaría de Carrera o los carga el estudiante, según el requisito |
| DEC-03 | La numeración es correlativa y automática, con posibilidad de indicarla a mano |
| DEC-04 | El Memorando 162 admite firma autógrafa o electrónica externa. FirmaEC está simulado: el Decano carga el PDF ya firmado |
| DEC-05 | El sistema no puede alterar el promedio del récord académico |

## Decisiones técnicas y de producto

El código cita estos identificadores.

| Decisión | Contenido |
|---|---|
| DT-03 | Las escrituras comparten un límite de 30 por minuto y usuario |
| DT-04 | El contador de límites vive en la memoria de cada proceso: con varios workers, el límite efectivo es por worker |
| DT-10 | Si el SHA-256 de un documento no coincide al descargarlo, la API responde 500 y no lo entrega |
| DT-12 | `registrar_transicion()` es la única vía para cambiar el estado de un expediente: guarda estado, historial y auditoría en una transacción |
| DK-014 | `backend/openapi.yaml` es el único contrato versionado y coincide con el generado desde el código |
| DK-015 | El rol `RESPONSABLE_DEPENDENCIA` se retiró. La Secretaría de Carrera tramita prácticas, idioma B1 y Tesorería |
| DK-016 | Mensajería interna entre usuarios activos. Quien revisa o decide lee los documentos de los expedientes de su ámbito |
