---
title: "Configuración"
---

# Configuración

## Entornos

| | Desarrollo | Pruebas | Producción |
|---|---|---|---|
| Settings de Django | `config.settings.local` | `test` (SQLite) y `test_postgres` | `config.settings.production` |
| Ejecución | `docker-compose.yml` | pytest y Vitest | `docker-compose.prod.yml` |
| Servidor | `runserver` | — | Gunicorn |
| Migraciones | Manuales | Automáticas | Al arrancar |
| HTTPS y cookies | HTTP local | — | HTTPS obligatorio, HSTS y cookies `Secure` |
| Clave del 2FA | Derivada de `SECRET_KEY` si falta | Desechable | `MFA_ENCRYPTION_KEYS` obligatoria |
| Fuente académica | MockSGA (simulación) | MockSGA (simulación) | Sin proveedor: responde 503 |
| Correo | Log del backend | Memoria | SMTP con TLS, obligatorio |
| Swagger y ReDoc | Abiertos | — | Solo administradores |

## Archivos de ejemplo

| Archivo | Para qué |
|---|---|
| `.env.example` (raíz) | Variables que lee `docker-compose.yml` |
| `backend/.env.example` | Todas las variables del backend, para ejecutarlo sin Docker |
| `frontend/.env.example` | Variables `VITE_*`, para ejecutar Vite sin Docker |

Los archivos `.env` no se versionan.

> Definir una variable en el `.env` de la raíz no basta para que llegue al contenedor: cada Compose entrega solo las que enumera en `environment`.

## Variables del backend

| Variable | Obligatoria | Por defecto | Uso |
|---|---|---|---|
| `SECRET_KEY` | Sí | — | Firma de sesiones, CSRF y enlaces de recuperación |
| `JWT_SIGNING_KEY` | Sí | — | Firma de los JWT. Debe ser distinta de `SECRET_KEY` |
| `DB_PASSWORD` | Sí | — | Contraseña de la base (en Compose, `POSTGRES_PASSWORD`) |
| `DB_NAME`, `DB_USER`, `DB_HOST`, `DB_PORT` | No | `sgt_siaaf`, `sgt_user`, `localhost`, `5432` | Conexión |
| `DEBUG` | No | `False` | `local` lo activa siempre; `production` lo desactiva siempre |
| `ALLOWED_HOSTS` | En producción | vacío | Hosts admitidos |
| `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS` | En producción | — | Orígenes HTTPS del frontend |
| `FRONTEND_BASE_URL` | En producción | `http://localhost:8000` | Origen de los enlaces enviados por correo |
| `EMAIL_*`, `DEFAULT_FROM_EMAIL` | En producción | Consola | Envío de correo. Ver [Despliegue](despliegue.md) |
| `TRUSTED_PROXIES` | No | Rangos privados | Proxies de confianza para obtener la IP real |
| `CSP_CONNECT_SRC_EXTRA` | No | — | Orígenes adicionales de la CSP |
| `LOG_DIR` | No | `/var/log/sgt-siaaf` | Registros rotativos, solo en producción |

### Límites de uso

| Variable | Por defecto | Se aplica a |
|---|---|---|
| `AUTH_THROTTLE_RATE` | `5/minute` | Inicio de sesión, por IP |
| `MFA_THROTTLE_RATE` | `10/minute` | Segundo factor, por IP |
| `PASSWORD_RESET_THROTTLE_RATE` | `10/hour` | Recuperación, por IP |
| `DOCUMENT_UPLOAD_THROTTLE` | `10/hour` | Carga de documentos, por usuario |
| `MUTANT_THROTTLE_RATE` | `30/minute` | Resto de escrituras, por usuario |

### Segundo factor

| Variable | Por defecto |
|---|---|
| `MFA_ENCRYPTION_KEYS` | Derivada de `SECRET_KEY` en desarrollo; obligatoria en producción |
| `MFA_CHALLENGE_TTL_SECONDS`, `MFA_CHALLENGE_MAX_ATTEMPTS` | `300`, `5` |
| `MFA_USER_MAX_FAILURES`, `MFA_USER_LOCKOUT_MINUTES` | `10`, `15` |
| `MFA_TRUSTED_DEVICE_DAYS`, `MFA_RESET_COOLDOWN_HOURS` | `5`, `72` |

Política y rotación de claves: [política de 2FA](../autenticacion/politica-2fa.md).

### Fuente académica

`ACADEMIC_PROFILE_PROVIDER` y `ACADEMIC_PROFILE_MOCK_ALLOWED` seleccionan la fuente. La simulación MockSGA está prohibida en producción. Detalle: [perfil académico y MockSGA](../academico/perfil-academico-mock-sga.md).

## Variables del frontend

| Variable | Obligatoria | Uso |
|---|---|---|
| `VITE_API_BASE_URL` | Sí | Origen de la API, sin barra final. Se fija al compilar |
| `VITE_APP_NAME` | No | Nombre mostrado en la interfaz |
| `VITE_DEMO_MODE` | No | Muestra el aviso de entorno de demostración |
| `VITE_USE_MOCKS` | No | Reservada para MSW, que solo usan las pruebas |
