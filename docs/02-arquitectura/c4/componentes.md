---
title: "C4 — Nivel 3: Componentes"
---

# C4 Nivel 3 — Componentes del backend

```mermaid
flowchart TB
    subgraph api["API Backend (Django/DRF)"]
        AUTH["authentication<br/>usuarios, roles, 2FA, JWT,<br/>matriz RBAC"]
        EXP["expedientes<br/>ciclo de vida, envío formal,<br/>bandeja por rol, plazos laborables"]
        PET["peticiones<br/>catálogo Art. 235, peticiones,<br/>PDF versionados"]
        VER["verificacion<br/>checklist, observaciones,<br/>subsanación, RN-003"]
        RES["resoluciones<br/>informe 590, declaratoria 162,<br/>PDF ReportLab"]
        NOT["notificaciones<br/>avisos internos + auditoría JSONB"]
        ACA["academico<br/>catálogo y perfil académico,<br/>MockSGA"]
        MEN["mensajeria<br/>mensajes entre usuarios"]
        CORE["core (infraestructura)<br/>ScopeFilterMixin anti-IDOR,<br/>validación PDF, storage privado, mock SGA"]
        SPEC["drf-spectacular<br/>OpenAPI: /schema/, /docs/, /redoc/"]
    end

    EXP --> CORE
    PET --> CORE
    VER --> CORE
    RES --> CORE
    EXP --> ACA
```

## Responsabilidades por componente

| Componente | Casos de uso (services/) | Reglas clave |
|---|---|---|
| authentication | Ingreso, segundo factor, recuperación y perfil | JWT solo tras el segundo factor; matriz de mundo cerrado |
| academico | Perfil académico | La carrera la decide el servidor |
| expedientes | `crear_expediente`, `enviar_expediente`, `transiciones`, `PlazoLaboralCalculator` | 1 expediente activo; 5 requisitos Art. 235; plazo 8 días hábiles con pausa/reanudación |
| peticiones | `solicitar_emision`, `cargar_documento` | PENDIENTE→SOLICITADO; PDF ≤10 MB con magic bytes y SHA-256; versionado N+1 |
| verificacion | `evaluar_checklist`, `registrar_observacion`, `subsanar_requisito`, `validar_checklist_completo` | Bloqueo pesimista; motivo obligatorio; pausa/reanudación del plazo; RN-003 |
| resoluciones | `emitir_informe`, `declarar_aptitud`, `PDFGeneratorAdapter` | Checklist 100 % VERIFICADO; rechazo NO APTO; numeración PROV-590/MEM-162 |
| notificaciones | `notification_service` (despacho sincrónico) | Notificación al actor correcto por evento; auditoría JSONB |
| mensajeria | Enviar, listar y marcar mensajes | Solo los leen remitente y destinatario |
