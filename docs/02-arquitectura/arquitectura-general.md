---
title: "Arquitectura general"
---

# Arquitectura general

## Visión de alto nivel

SGT-SIAAF es un **monolito modular con arquitectura hexagonal** en el backend y una **SPA** en el frontend, comunicadas por una API REST con JWT (ADR-0001, ADR-0002).

```mermaid
flowchart LR
    U[Usuarios<br/>7 roles] -->|HTTPS/JSON + JWT| SPA[SPA React<br/>frontend/]
    SPA --> API[API Django/DRF<br/>/api/v1/]
    API --> DB[(PostgreSQL 16)]
    API --> FS[(Almacenamiento<br/>privado de PDFs)]
    API -.simulado.-> SGA[SGA/SIAAF<br/>institucional]
```

## Principios arquitectónicos

1. **Hexagonal**: dominio puro (`domain/`), casos de uso (`services/`), adaptadores Django (`adapters/`). La lógica de negocio no conoce HTTP ni ORM en su núcleo (p. ej. `PlazoLaboralCalculator`).
2. **Monolito modular**: cada app es un módulo con límites explícitos; `core` es infraestructura compartida que las apps consumen sin depender de ellas.
3. **Mundo cerrado de permisos**: toda autorización pasa por la matriz RBAC; una celda vacía deniega.
4. **Transacciones íntegras**: todo caso de uso de escritura opera en `atomic` + `select_for_update` (Constitución C-009).
5. **Contrato primero**: el OpenAPI se genera del código (drf-spectacular) y se versiona en `backend/openapi.yaml`.

## Componentes de despliegue (desarrollo)

| Componente | Tecnología | Puerto |
|---|---|---|
| Nginx | Sirve el frontend compilado y reenvía la API | 8000 → 80 |
| Backend | Django 5.2 + DRF | 8000 (interno) |
| Base de datos | PostgreSQL 16 | 5432 (interno) |

## Flujo del trámite (mapeado a módulos)

| Paso | Actor | Módulo | Operación |
|---|---|---|---|
| 1. Crear solicitud | Estudiante | expedientes | `POST /expedientes/` |
| 2. Solicitar emisión de documento | Estudiante | peticiones | `POST /peticiones/{id}/solicitar-emision/` |
| 3. Cargar PDF | Estudiante/Secretaría | peticiones | `POST /peticiones/{id}/documento/` |
| 4. Enviar formalmente | Estudiante | expedientes | `POST /expedientes/{id}/enviar/` |
| 5. Iniciar la verificación | Secretario Abogado | expedientes | `POST /expedientes/{id}/iniciar-verificacion/` |
| 6. Evaluar checklist | Jurista | verificacion | `PUT /checklist/{id}/` |
| 7. Observar / subsanar | Jurista / Estudiante | verificacion | `POST /expedientes/{id}/observar/`, `POST /checklist/{id}/subsanar/` |
| 8. Emitir informe | Secretario Abogado | resoluciones | `POST /informes/` |
| 9. Declarar aptitud | Decano | resoluciones | `POST /declaratorias/` |
| Transversal | Todos | notificaciones | `GET /notificaciones/`, `PATCH /notificaciones/{id}/marcar-leida/` |
