---
title: "Mantenimiento"
---

# Mantenimiento

## Rutinas

| Tarea | Cuándo | Comando |
|---|---|---|
| Aplicar migraciones | Tras actualizar el código (en producción, automático) | `docker compose exec backend python manage.py migrate` |
| Comprobar modelos y migraciones | Antes de integrar | `python manage.py makemigrations --check --dry-run` |
| Regenerar el contrato OpenAPI | Al cambiar la API | `python manage.py spectacular --validate --file openapi.yaml` |
| Detectar archivos sin registro en la base | Periódicamente | `python manage.py reconciliar_archivos` (solo lectura por defecto) |
| Rotar la clave del 2FA | Según la política | `python manage.py rotate_mfa_keys` |
| Actualizar dependencias | Con cada PR de Dependabot | Revisar CI antes de integrar |

## Respaldo y restauración

No hay respaldos automáticos: debe programarlos quien opere el sistema. Una copia completa incluye la base **y** los archivos, tomados a la vez.

```bash
docker compose exec -T db sh -c 'pg_dump -Fc -U $POSTGRES_USER $POSTGRES_DB' > sgt_siaaf.dump
docker compose exec -T backend tar -C /app/backend/src/media -czf - . > media.tar.gz
```

Para restaurar. **Sustituye la base y los archivos actuales**:

```bash
docker compose stop backend
docker compose exec -T db sh -c 'dropdb -U $POSTGRES_USER --force $POSTGRES_DB && createdb -U $POSTGRES_USER $POSTGRES_DB'
docker compose exec -T db sh -c 'pg_restore -U $POSTGRES_USER -d $POSTGRES_DB' < sgt_siaaf.dump
docker compose start backend
docker compose exec -T backend sh -c 'find src/media -mindepth 1 -delete && tar -C src/media -xzf -' < media.tar.gz
```

Las copias contienen datos personales y documentos: guárdelas fuera del repositorio, con acceso restringido.

## Consola de administración

`/admin/` es una herramienta interna de soporte ([ADR-0009](../adr/0009-django-admin-consola-interna.md)): permite gestionar usuarios y roles y consultar el trámite en modo de solo lectura. No aplica el segundo factor, por lo que en producción debe restringirse por red.
