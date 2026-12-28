# Backend de SGT-SIAAF

API REST en Django y Django REST Framework, con arquitectura hexagonal sobre un monolito modular ([ADR-0001](../docs/adr/0001-arquitectura-hexagonal-monolito-modular.md)). Para levantar el proyecto completo, siga el [README principal](../README.md).

## Estructura

| Ruta | Contenido |
|---|---|
| `src/config/` | Rutas, WSGI/ASGI y `settings/`: `base`, `local`, `production`, `test` y `test_postgres` |
| `src/core/` | Puertos y adaptadores compartidos |
| `src/apps/` | Un paquete por módulo ([inventario](../docs/03-modulos/inventario-modulos.md)) |
| `tests/integration/` | Pruebas con PostgreSQL real ([cómo ejecutarlas](tests/integration/README.md)) |
| `tests/e2e/` | Trámite completo |
| `openapi.yaml` | Contrato de la API |
| `entrypoint.sh`, `gunicorn.conf.py`, `healthcheck.py` | Arranque y salud de la imagen de producción |

## Desarrollo sin Docker

Pasos y requisitos: [entorno de desarrollo](../docs/08-infraestructura/entorno-desarrollo.md). El archivo de variables es `backend/src/.env`, que no se versiona.

## Pruebas y calidad

```bash
python -m pytest -ra src/apps src/core tests    # SQLite en memoria; omite las que exigen PostgreSQL
flake8 src
bandit -r src/ -c .bandit
```

## Contrato OpenAPI

Se genera desde el código. Si cambia la API, regenérelo y revise la diferencia; CI falla si no coincide.

```bash
python manage.py spectacular --validate --file openapi.yaml
```

## Comandos propios

| Comando | Uso |
|---|---|
| `registrar_entorno_bd` | Marca la base como desarrollo o producción |
| `seed_initial_data` | Crea los roles y las 7 cuentas demo |
| `seed_mock_sga` | Carga el catálogo académico y los perfiles simulados |
| `seed_sgt_siaaf` | Carga el dataset de demostración |
| `limpiar_datos_prueba` | Retira el dataset de demostración |
| `rotate_mfa_keys` | Vuelve a cifrar los secretos del segundo factor al rotar la clave |
| `reconciliar_archivos` | Detecta diferencias entre la base y los archivos |

Los de carga y limpieza solo funcionan en una base marcada como desarrollo. Detalle: [datos iniciales](../docs/08-infraestructura/datos-iniciales.md) y [mantenimiento](../docs/08-infraestructura/mantenimiento.md).
