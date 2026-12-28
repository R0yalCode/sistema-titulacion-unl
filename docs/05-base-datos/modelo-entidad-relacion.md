---
title: "Modelo entidad-relación"
---

# Modelo entidad-relación

Diagrama de las entidades del trámite en [Arquitectura de base de datos](../02-arquitectura/arquitectura-base-datos.md).

## Entidades por dominio

### Identidad (authentication)

| Entidad | Descripción |
|---|---|
| `User` | Usuario institucional: UUID, username, cédula única, `carrera_id`/`facultad_id` (UUID sueltos, indexados) |
| `Role` | Catálogo cerrado de 7 roles |
| `UserRole` | Asignación única (usuario, rol) con fecha |
| `MfaDevice`, `MfaRecoveryCode`, `MfaChallenge`, `TrustedDevice` | Segundo factor: secreto cifrado y valores guardados como hash |
| `EventoAutenticacion` | Auditoría de ingreso y segundo factor |
| `IdentidadEntornoBD` | Marca la base como desarrollo o producción |

### Catálogo académico (academico)

| Entidad | Descripción |
|---|---|
| `Facultad`, `Carrera` | Catálogo; la carrera determina la facultad |
| `PerfilSGASimulado` | Perfil que devuelve MockSGA para una cédula |
| `EventoCatalogoAcademico` | Bitácora de cambios del catálogo |

### Trámite (expedientes)

| Entidad | Descripción |
|---|---|
| `ExpedienteTitulacion` | Unidad del trámite: numeración única, estado (7), fechas de recepción/límite, días acumulados, `activa` |
| `HistorialEstado` | Bitácora de transiciones (estado anterior/nuevo, registrador) |

### Requisitos (peticiones)

| Entidad | Descripción |
|---|---|
| `CatalogoDocumental` | Requisito del reglamento: código único, fase, rol emisor sugerido, activo |
| `PeticionDocumental` | Requisito instanciado en un expediente (único por par) con estado propio |
| `DocumentoEntregado` | Versión N de un PDF entregado (hash, tamaño, vigencia) |

### Verificación (verificacion)

| Entidad | Descripción |
|---|---|
| `ChecklistVerification` | Evaluación del jurista por requisito (única por par expediente-requisito) |
| `ObservacionAccionable` | Motivo que bloquea una petición; se cierra al subsanar |

### Resolución (resoluciones)

| Entidad | Descripción |
|---|---|
| `InformeAptitud` | Providencia 590 (1:1 con expediente) |
| `DeclaratoriaAptitud` | Memorando 162 (1:1 con expediente) |

### Comunicación (notificaciones)

| Entidad | Descripción |
|---|---|
| `NotificacionInterna` | Mensaje in-app a un usuario, contextualizado en expediente/petición |
| `EventoAuditoria` | Registro inmutable de acciones con detalles JSONB |

### Mensajería (mensajeria)

| Entidad | Descripción |
|---|---|
| `MensajeInterno` | Mensaje entre dos usuarios, con su conversación |

## Cardinalidades clave

- User 1—N Expediente (PROTECT), 1 expediente activo por estudiante (regla de servicio).
- Expediente 1—N PeticionDocumental (exactamente 5 al crear, Fase 1).
- PeticionDocumental 1—N DocumentoEntregado (versionado N+1, 1 vigente).
- Expediente 1—0..1 InformeAptitud / DeclaratoriaAptitud (OneToOne PROTECT).
