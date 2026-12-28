---
title: "Solución de problemas"
---

# Operación habitual y solución de problemas

Comandos para el entorno de desarrollo (`docker-compose.yml`).

## Operaciones habituales

El código se copia dentro de las imágenes: actualizar Git no cambia lo que ejecuta un contenedor hasta reconstruirlo.

| Situación | Comando |
|---|---|
| Tras `git pull` o cambiar código, dependencias o un Dockerfile | `docker compose up --build -d` |
| Encender de nuevo sin cambios | `docker compose up -d` |
| Solo cambió el frontend | `docker compose up --build -d nginx` |
| Solo se editó `nginx/nginx.conf` | `docker compose restart nginx` |
| Hay migraciones nuevas | `docker compose exec backend python manage.py migrate` |
| Ver los registros (incluye los correos de desarrollo) | `docker compose logs -f backend` |
| Detener y conservar los datos | `docker compose down` |

> `docker compose down -v` **elimina la base de datos y todos los archivos subidos**.

## Problemas frecuentes

| Problema | Qué hacer |
|---|---|
| `POSTGRES_PASSWORD is required` o `SECRET_KEY is required` | Cree el `.env` de la raíz con las tres variables obligatorias |
| `port is already allocated` | Libere el puerto 8000: otro contenedor o proceso lo está usando |
| `password authentication failed for user` | El volumen conserva la contraseña con la que se creó. Restaure ese valor en `.env` |
| Errores de tablas inexistentes | Aplique las migraciones |
| 502 al abrir la aplicación | El backend aún arranca. Revise `docker compose ps` y `docker compose logs backend` |
| El frontend no refleja los cambios | `docker compose up --build -d nginx` |
| La API falla desde el navegador | Use `http://localhost:8000`, no `127.0.0.1`: son orígenes distintos |
| «Ingrese un correo institucional válido» | Escriba el correo completo `@unl.edu.ec`, no el nombre de usuario |
| «Demasiados intentos…» | Se admiten 5 ingresos por minuto desde la misma red. Espere un minuto |
| El código TOTP es rechazado | Active la hora automática del teléfono y use el código vigente. Cada código sirve una vez |
| El código TOTP nunca es válido tras cambiar `SECRET_KEY` | En desarrollo la clave del 2FA se deriva de ella. [Restablezca el 2FA](guia-acceso.md#recuperar-el-acceso) |
| No llega el correo de recuperación | En desarrollo no se envía: aparece en `docker compose logs backend` |
| `seed_initial_data` pide `SEED_DEMO_PASSWORD` | Pásela con `docker compose exec -e`. Ver [Datos iniciales](datos-iniciales.md) |
| Un comando `seed_*` indica que solo puede ejecutarse en desarrollo | Registre la base local como desarrollo. En producción, el rechazo es correcto |
| Producción no arranca: `ya está registrada como desarrollo` | Esa base es de desarrollo. Conecte una base de producción |
| Producción no arranca con `ImproperlyConfigured` | Revise las variables indicadas en [Despliegue](despliegue.md) |
