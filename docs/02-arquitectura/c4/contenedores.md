---
title: "C4 — Nivel 2: Contenedores"
---

# C4 Nivel 2 — Diagrama de contenedores

```mermaid
flowchart TB
    U["Usuario (7 roles)<br/>Navegador"]

    subgraph sgt["SGT-SIAAF"]
        NG["Proxy<br/>Nginx 1.24"]
        SPA["Aplicación web (SPA)<br/>React 19, Vite, TanStack Query"]
        API["API Backend<br/>Django 5.2 + DRF 3.16 (hexagonal)"]
        ADM["Django Admin<br/>consola interna (ADR-0009)"]
        DB[("Base de datos<br/>PostgreSQL 16")]
        FS[("Almacenamiento privado<br/>MEDIA_ROOT/private<br/>PDFs")]
    end

    SGA["SGA/SIAAF (mock)<br/>récord académico simulado"]

    U -->|HTTPS| NG
    NG --> SPA
    NG --> API
    NG --> ADM
    SPA -->|JSON + JWT Bearer| API
    API -->|SQL, psycopg 3| DB
    API -->|guarda/lee PDFs| FS
    API -.in-process, mock.-> SGA
```

## Descripción

| Contenedor | Responsabilidad |
|---|---|
| Nginx | Punto de entrada único: sirve el frontend compilado y reenvía la API |
| Aplicación web | Interfaz, con rutas protegidas por rol |
| API | Reglas del trámite, permisos, plazos y documentos |
| PostgreSQL 16 | Persistencia transaccional |
| Almacenamiento privado | PDF sin URL pública; solo se descargan por la API autorizada |
| Django Admin | Soporte interno, en el mismo proceso que la API |

En desarrollo el backend usa `runserver` y `DEBUG`; en producción, Gunicorn y HTTPS ([Docker](../../08-infraestructura/docker.md)).
