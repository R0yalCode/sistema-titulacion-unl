# SGT-SIAAF — Sistema de Gestión del Trámite de Titulación

Aplicación web que reúne en un expediente digital el trámite de **Declaratoria de Aptitud Legal** (Art. 235 del Reglamento de Régimen Académico) de la Universidad Nacional de Loja.

> **Estado:** formalmente entregado como producto académico. Es una simulación con datos sintéticos, no un servicio oficial, y no está autorizado ni preparado para producción ([limitaciones](#seguridad-y-limitaciones)).

**Contenido:** [Qué resuelve](#qué-resuelve) · [Funciones](#funciones) · [Arquitectura](#arquitectura) · [Instalación](#instalación) · [Datos de demostración](#datos-de-demostración) · [Primer ingreso](#primer-ingreso) · [Uso diario](#uso-diario) · [Pruebas](#pruebas) · [Estructura](#estructura) · [Seguridad y limitaciones](#seguridad-y-limitaciones) · [Documentación](#documentación) · [Equipo y licencia](#equipo-y-licencia)

## Qué resuelve

Para obtener la declaratoria, el estudiante debe reunir cinco documentos de distintas dependencias, que luego se revisan, corrigen y resuelven. SGT-SIAAF concentra ese recorrido:

1. El **estudiante** crea la solicitud y pide o carga los cinco documentos.
2. La **Secretaría de Carrera** tramita los certificados que le corresponden.
3. **Secretaría-Abogacía**, con apoyo del analista, verifica cada requisito y registra observaciones.
4. El estudiante corrige lo observado; mientras tanto, el plazo de atención queda en pausa.
5. El Secretario Abogado emite el **informe de aptitud** y el **Decano** registra la **declaratoria**.

## Funciones

- **Expediente único** con estados, historial y plazo de ocho días hábiles.
- **Documentos PDF** privados y versionados, con vista previa y comprobación de integridad.
- **Siete roles** con permisos evaluados en el servidor y limitados a su carrera, facultad o expedientes propios.
- **Ingreso con segundo factor** (TOTP), códigos de recuperación y restablecimiento por enlace.
- **Panel del estudiante y bandeja del personal**, con avisos de las tareas pendientes.
- **Mensajes internos** entre usuarios y perfil personalizable.
- **Auditoría** de las acciones del trámite y del acceso.
- **API REST** documentada con OpenAPI.

## Arquitectura

```text
Navegador ──► Nginx :8000 ─┬─► aplicación React compilada
                           └─► /api/, /admin/, /health/, /static/ ──► Django ──► PostgreSQL
                                                                         └────► PDF privados
```

El backend es un monolito modular con arquitectura hexagonal: las reglas del trámite no dependen de la capa HTTP.

| Capa | Tecnologías |
|---|---|
| Frontend | React 19, TypeScript 5, Vite 8, React Router 7, TanStack Query 5 |
| Backend | Python 3.12, Django 5.2, Django REST Framework, drf-spectacular |
| Acceso | JWT (Simple JWT), TOTP (PyOTP) |
| Datos y documentos | PostgreSQL 16, ReportLab |
| Infraestructura | Docker Compose, Nginx, Gunicorn en producción |
| Calidad | pytest, Vitest, Testing Library, ESLint, GitHub Actions, Safety, Bandit, Gitleaks |

## Instalación

Prepara un entorno de **desarrollo local**. Necesita:

- Git.
- Docker con Docker Compose v2 (`docker compose version`).
- Python 3, solo para generar las claves del paso 2.
- El puerto **8000** libre y unos 4 GB de memoria disponibles.

Los comandos son para Linux, macOS o WSL.

### 1. Clonar

La versión vigente está en la rama **`develop`**; `main` contiene una entrega anterior.

```bash
git clone -b develop https://github.com/R0yalCode/sistema-titulacion-unl.git
cd sistema-titulacion-unl
```

### 2. Configurar las variables

Copie la plantilla y genere claves propias:

```bash
cp .env.example .env
python3 - <<'PY'
import pathlib, secrets
ruta = pathlib.Path(".env")
texto = ruta.read_text()
for clave in ("POSTGRES_PASSWORD", "SECRET_KEY", "JWT_SIGNING_KEY"):
    texto = texto.replace(f"{clave}=\n", f"{clave}={secrets.token_urlsafe(48)}\n")
ruta.write_text(texto)
PY
chmod 600 .env
```

No versione `.env` ni cambie después `POSTGRES_PASSWORD` o `SECRET_KEY`: la base conserva la contraseña con la que se creó, y el segundo factor de desarrollo depende de `SECRET_KEY`.

### 3. Construir y levantar

```bash
docker compose up -d --build --wait
```

La primera vez descarga y compila las imágenes. El comando termina cuando los servicios están listos.

### 4. Crear las tablas

```bash
docker compose exec backend python manage.py migrate
```

### 5. Comprobar

```bash
docker compose ps                          # db y backend: healthy; nginx: running
curl http://localhost:8000/health/         # {"status": "ok"}
```

| Recurso | Dirección |
|---|---|
| Aplicación | http://localhost:8000/ |
| Ingreso | http://localhost:8000/login |
| API, con Swagger | http://localhost:8000/api/v1/docs/ |
| Contrato OpenAPI | http://localhost:8000/api/v1/schema/ |
| Consola de administración | http://localhost:8000/admin/ |

Use `localhost`, no `127.0.0.1`: el navegador los trata como sitios distintos y bloquearía las llamadas a la API.

## Datos de demostración

Una instalación nueva no tiene usuarios. Estos comandos crean una cuenta ficticia por rol, solo en bases locales. Defina una contraseña exclusiva para la demostración:

```bash
docker compose exec backend python manage.py registrar_entorno_bd desarrollo --confirmar-base sgt_siaaf

read -rsp "Contraseña para las cuentas demo: " SEED_DEMO_PASSWORD; echo
docker compose exec -e SEED_DEMO_PASSWORD="$SEED_DEMO_PASSWORD" backend python manage.py seed_initial_data
unset SEED_DEMO_PASSWORD

docker compose exec backend python manage.py seed_mock_sga --asignar-ambito-personal
```

| Correo | Rol |
|---|---|
| `sgtdemo.estudiante_1@unl.edu.ec` | Estudiante |
| `sgtdemo.secretaria_carrera@unl.edu.ec` | Secretaría de Carrera |
| `sgtdemo.secretario_abogado@unl.edu.ec` | Secretario Abogado |
| `sgtdemo.analista_apoyo@unl.edu.ec` | Analista de Apoyo |
| `sgtdemo.decano_feirnnr@unl.edu.ec` | Decano |
| `sgtdemo.director_computacion@unl.edu.ec` | Director de Carrera |
| `sgtdemo.admin_sys@unl.edu.ec` | Administrador |

No son cuentas institucionales ni buzones reales. Repetir los comandos no duplica datos ni cambia contraseñas.

Para ver trámites en cada etapa sin prepararlos a mano, cargue también el [dataset de pruebas](docs/testing/DATASET_PRUEBAS_INSTITUCIONAL.md): 26 cuentas y 7 expedientes con sus PDF.

## Primer ingreso

1. Abra http://localhost:8000/login y escriba el **correo completo** y la contraseña.
2. Escanee el código QR con Google Authenticator u otra aplicación TOTP.
3. Escriba el código de 6 dígitos.
4. Guarde los 10 códigos de recuperación: no vuelven a mostrarse.

El estudiante llega a su panel y el personal a su bandeja. La sesión dura 30 minutos.

En desarrollo no se envían correos: los enlaces de recuperación aparecen en `docker compose logs backend`. Más detalle en la [guía de acceso](docs/08-infraestructura/guia-acceso.md).

## Uso diario

| Acción | Comando |
|---|---|
| Encender | `docker compose up -d --wait` |
| Detener, conservando los datos | `docker compose down` |
| Aplicar cambios de código | `docker compose up -d --build --wait` y luego `migrate` |
| Ver los registros | `docker compose logs -f backend` |

> `docker compose down -v` **borra la base de datos y los documentos cargados**.

Si algo falla, consulte la [solución de problemas](docs/08-infraestructura/solucion-problemas.md).

## Pruebas

No usan la base de Docker: las del backend crean una base temporal en memoria.

**Backend**, con Python 3.12:

```bash
cd backend
python3.12 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
export SECRET_KEY=$(python -c 'import secrets; print(secrets.token_urlsafe(50))')
export JWT_SIGNING_KEY=$(python -c 'import secrets; print(secrets.token_urlsafe(50))')
export MFA_ENCRYPTION_KEYS=$(python -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())')
export DB_PASSWORD=pruebas
python -m pytest -ra src/apps src/core tests
```

**Frontend**, con Node.js 24:

```bash
cd frontend
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
```

GitHub Actions repite estas comprobaciones y añade pruebas con PostgreSQL, la validación del contrato OpenAPI y análisis de seguridad. Últimas cifras: [resultados de validación](docs/09-calidad/resultados-validacion.md).

## Estructura

```text
backend/                  API: src/apps (módulos), src/core (compartido), tests
frontend/                 Aplicación web
nginx/                    Configuración de Nginx para desarrollo y producción
docs/                     Documentación técnica
scripts/                  Versionado y prueba de acceso de extremo a extremo
Dockerfile                Imagen del backend
docker-compose.yml        Entorno de desarrollo
docker-compose.prod.yml   Entorno de producción
```

## Seguridad y limitaciones

**Controles:** segundo factor obligatorio para usar la API, permisos por rol y ámbito, documentos sin dirección pública, límites de frecuencia, secretos cifrados y auditoría. Detalle y riesgos conocidos: [consideraciones de seguridad](docs/06-seguridad/consideraciones-seguridad.md).

**Integraciones simuladas o inexistentes:**

| Sistema | Situación |
|---|---|
| SGA/SIAAF | Simulado con MockSGA. En producción está prohibido y, sin un proveedor real, no se pueden crear expedientes |
| SAC/CAS | No integrado. Las cuentas son propias del sistema |
| FirmaEC | No integrada. El Decano carga el memorando ya firmado |

**Falta para usarlo en producción:**

- Autorización institucional y un proveedor académico real.
- Dominio, certificados y servidor de correo de la institución.
- Respaldos automáticos de la base y los documentos.
- Restringir `/admin/`, que no aplica el segundo factor.
- Probar el recorrido completo con la configuración de producción.

Solo cubre la declaratoria de aptitud legal: propuestas, tutorías, sustentaciones y registro de títulos no están implementados.

## Documentación

| Tema | Documento |
|---|---|
| Arquitectura y decisiones | [Arquitectura general](docs/02-arquitectura/arquitectura-general.md) · [Decisiones](docs/02-arquitectura/decisiones-arquitectonicas.md) |
| Módulos y API | [Inventario](docs/03-modulos/inventario-modulos.md) · [API](docs/04-api/introduccion.md) · [Contrato OpenAPI](backend/openapi.yaml) |
| Roles y permisos | [Matriz de permisos](docs/06-seguridad/roles-permisos.md) |
| Configuración y operación | [Variables](docs/08-infraestructura/configuracion.md) · [Docker](docs/08-infraestructura/docker.md) · [Mantenimiento](docs/08-infraestructura/mantenimiento.md) |
| Despliegue | [Producción y condiciones pendientes](docs/08-infraestructura/despliegue.md) |
| Especificación | [Requisitos y principios](docs/especificacion/README.md) |
| Contribuir | [Flujo de trabajo](CONTRIBUTING.md) |

## Equipo y licencia

Proyecto de la asignatura Desarrollo Basado en Plataformas, carrera de Computación, Universidad Nacional de Loja.

[Royel Jima](https://github.com/R0yalCode) · [Steeven Pardo](https://github.com/Dan1el17) · [Mark Gonzalez](https://github.com/7777-C) · [Juan Calopino](https://github.com/JuanCalopinoo) · [Jimmy Ontaneda](https://github.com/JJOC3S)

Licencia [MIT](LICENSE).
