# Cómo contribuir

## Flujo de trabajo

```text
main            versiones entregadas
 └── develop    integración
      └── feat/…, fix/…, docs/…   una rama por tarea
```

1. Cree la rama desde `develop` actualizada:

   ```bash
   git switch develop && git pull --ff-only origin develop
   git switch -c feat/descripcion-breve
   ```

2. Haga commits pequeños, cada uno con un solo propósito.
3. Ejecute las [comprobaciones](#comprobaciones) y publique la rama.
4. Abra un pull request hacia `develop`. Se integra con `--no-ff` tras la revisión.

El responsable del repositorio decide cuándo `develop` pasa a `main`. No se trabaja directamente sobre ninguna de las dos.

## Commits

Se usa [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/), en español:

```text
tipo(ámbito): descripción breve en imperativo

Qué problema resuelve, qué cambió y cómo se comprobó.
```

Tipos: `feat`, `fix`, `refactor`, `docs`, `test`, `build`, `ci`, `chore`, `perf` y `security`.

- El autor del commit es la persona responsable de la tarea.
- Añada archivos por su ruta, no con `git add .`.
- No reescriba el historial publicado ni use `--force`.

## Comprobaciones

```bash
# backend/
python -m pytest -ra src/apps src/core tests
python manage.py makemigrations --check --dry-run

# frontend/
npm run lint && npm run typecheck && npm run test && npm run build
```

Si cambia la API, regenere el contrato desde `backend/` y revise la diferencia:

```bash
python manage.py spectacular --validate --file openapi.yaml
```

CI repite estas comprobaciones, además de las pruebas con PostgreSQL y el análisis de seguridad.

## Reglas del código

- Las reglas de negocio van en `domain/` y `services/`, no en las vistas ni en los componentes.
- El estado de un expediente solo cambia mediante `registrar_transicion()`.
- Los permisos se declaran en `RBAC_MATRIX`; una vista sin recurso declarado queda denegada.
- Los colores y tamaños del frontend salen de los tokens de `styles/`.
- Consulte con el equipo antes de añadir una dependencia.

## Datos y secretos

No suba archivos `.env`, claves, certificados, PDF cargados ni datos de personas reales. Los datos de demostración deben ser sintéticos.

## Documentación y versiones

Actualice la página de `docs/` que corresponda en el mismo cambio. Las versiones siguen el [esquema COSMOS](docs/versionado/COSMOS_VERSIONING.md) y las publica el responsable del repositorio.
