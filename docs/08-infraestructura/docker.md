---
title: "Docker"
---

# Docker y Docker Compose

Los pasos para levantar el sistema están en el [README](https://github.com/R0yalCode/sistema-titulacion-unl/blob/develop/README.md). Esta página explica cómo está armado.

## Servicios de desarrollo (`docker-compose.yml`)

| Servicio | Imagen | Función |
|---|---|---|
| `db` | `postgres:16` | Base de datos, accesible solo desde la red interna |
| `backend` | `Dockerfile`, target `development` | Django con `runserver`; arranca cuando `db` está sano |
| `nginx` | `frontend/Dockerfile`, target `web` | Compila y sirve el frontend, y reenvía `/api/`, `/admin/`, `/health/` y `/static/` a Django; arranca cuando `backend` está sano |

Solo `nginx` publica un puerto: `8000`. `docker compose up -d --wait` termina cuando los servicios están listos.

El backend no aplica las migraciones al arrancar: se ejecutan a mano con `migrate`. En producción lo hace `entrypoint.sh`.

## Dockerfile del backend

| Target | Uso | Usuario | Servidor |
|---|---|---|---|
| `development` | `docker-compose.yml` | `django` | `runserver` |
| `production` | `docker-compose.prod.yml` | `appuser` (UID 1000) | Gunicorn |

Ninguna imagen monta el código: tras cambiarlo hay que reconstruir.

```bash
docker compose up -d --build backend     # cambios en backend/
docker compose up -d --build nginx       # cambios en frontend/
docker compose restart nginx             # cambios en nginx/nginx.conf
```

## Volúmenes

| Volumen | Contenido |
|---|---|
| `postgres_data` | Base de datos |
| `media_data` | PDF cargados y fotografías de perfil |
| `static_data` | Archivos estáticos de Django |

Los de producción tienen nombres propios para no mezclarse con los de desarrollo.

`docker compose down` conserva los volúmenes. **`docker compose down -v` los borra**, junto con la base y los documentos.

## Producción

`docker-compose.prod.yml` usa `config.settings.production`, Gunicorn y HTTPS, y exige certificados y variables propias. Ver [despliegue](despliegue.md).
