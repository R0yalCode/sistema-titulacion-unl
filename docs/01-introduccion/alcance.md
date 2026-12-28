---
title: "Alcance"
---

# Alcance

## Dentro del alcance (Fase 1)

| Área | Contenido |
|---|---|
| Backend | API REST `/api/v1/` con autenticación de dos factores, expedientes, peticiones documentales, checklist, resoluciones, notificaciones y mensajes |
| Dominio | Máquina de estados del expediente (7 estados), plazos laborables, checklist, informe y declaratoria |
| Frontend | Aplicación web para los 7 roles: panel del estudiante, bandeja del funcionario, documentos, avisos, mensajes y perfil |
| Datos | PostgreSQL 16; almacenamiento privado de PDF con validación (10 MB, magic bytes, SHA-256) |
| Consola interna | Django Admin como consola de soporte (ADR-0009), modelos de solo lectura |

## Fuera del alcance (fases futuras)

- Integración real con SGA/SIAAF, SAC/CAS y FirmaEC.
- Gestión del trabajo de titulación: tutorías, sustentaciones, calificaciones, registro de titulados.
- Modalidades de titulación distintas a la declaratoria de aptitud legal.
- Notificaciones por correo electrónico sobre el trámite (DEC-01). Solo se envía correo para recuperar el acceso.
- Aplicación móvil.

## Restricciones normativas

Los principios del proyecto están en la [constitución](../especificacion/001-tramite-titulacion/constitucion.md). Prevalece sobre la especificación, los ADR y los planes.
