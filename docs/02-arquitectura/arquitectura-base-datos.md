---
title: "Arquitectura de base de datos"
---

# Arquitectura de base de datos

## Motor y configuración

- **PostgreSQL 16** en producción/desarrollo (Docker, healthcheck `pg_isready`); SQLite en memoria para pruebas.
- `CONN_HEALTH_CHECKS=True` y `CONN_MAX_AGE` configurados; zona horaria UTC.

## Modelo de datos del trámite

El diagrama muestra las entidades del trámite. Los módulos `academico`, `mensajeria` y `authentication` (segundo factor y auditoría de acceso) añaden sus propias tablas: ver [entidades por módulo](../05-base-datos/modelo-entidad-relacion.md).

```mermaid
erDiagram
    USER ||--o{ USER_ROLE : tiene
    ROLE ||--o{ USER_ROLE : agrupa
    USER ||--o{ EXPEDIENTE : inicia
    EXPEDIENTE ||--o{ HISTORIAL_ESTADO : registra
    EXPEDIENTE ||--o{ PETICION : contiene
    CATALOGO ||--o{ PETICION : tipifica
    PETICION ||--o{ DOCUMENTO : versiona
    USER ||--o{ DOCUMENTO : sube
    EXPEDIENTE ||--o{ CHECKLIST : verifica
    CATALOGO ||--o{ CHECKLIST : tipifica
    USER ||--o{ CHECKLIST : evalua
    EXPEDIENTE ||--o{ OBSERVACION : acumula
    PETICION ||--o{ OBSERVACION : motiva
    USER ||--o{ OBSERVACION : registra
    EXPEDIENTE ||--o| INFORME : resuelve
    EXPEDIENTE ||--o| DECLARATORIA : culmina
    USER ||--o{ INFORME : emite
    USER ||--o{ DECLARATORIA : firma
    USER ||--o{ NOTIFICACION : recibe
    EXPEDIENTE ||--o{ NOTIFICACION : contextualiza
    PETICION ||--o{ NOTIFICACION : referencia
    USER ||--o{ EVENTO_AUDITORIA : genera
    EXPEDIENTE ||--o{ EVENTO_AUDITORIA : audita
```

## Decisiones de modelado

| Decisión | Justificación |
|---|---|
| PK UUID en todas las entidades | No enumerabilidad; seguro en URLs |
| FK PROTECT hacia User y CatalogoDocumental | Impide borrados con historial (política de no borrado) |
| UniqueConstraint `(expediente, requisito)` en peticiones y checklist | Un requisito = una petición = una verificación por expediente |
| Versionado N+1 de documentos con `(peticion, version)` único y `es_vigente` | Historial completo de entregas sin perder versiones |
| OneToOne expediente↔informe y expediente↔declaratoria | La resolución es única e inmutable |
| `EventoAuditoria.detalles` JSONB | Bitácora flexible e inmutable (C-008) |
| Índices compuestos en consultas frecuentes | Bandeja, notificaciones, auditoría temporal |

## Integridad y migraciones

Cada módulo tiene sus migraciones en `adapters/migrations/`. La del catálogo crea los 5 requisitos del Art. 235; las cuentas demo se cargan aparte ([datos iniciales](../08-infraestructura/datos-iniciales.md)).

## Limitaciones

- No hay respaldos automáticos ([mantenimiento](../08-infraestructura/mantenimiento.md)).
- `EventoAuditoria` crece sin particionado.
- `carrera_id` y `facultad_id` se guardan como UUID, sin clave foránea al catálogo académico.
