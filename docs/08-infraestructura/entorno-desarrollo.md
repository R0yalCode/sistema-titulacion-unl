---
title: "Entorno de desarrollo"
---

# Entorno de desarrollo

La vía recomendada es Docker Compose, descrita en el [README](https://github.com/R0yalCode/sistema-titulacion-unl/blob/develop/README.md). Esta página cubre el trabajo directo sobre el código, sin contenedores para el backend o el frontend.

## Requisitos

| Componente | Versión |
|---|---|
| Python | 3.12 |
| Node.js | 24 (la usada en la imagen y en CI) |
| PostgreSQL | 16 |
| Quarto (solo para el sitio de documentación) | ≥ 1.4 |

## Backend

Necesita un PostgreSQL accesible con la base y el usuario indicados en `.env`.

```bash
cd backend
python3.12 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
cp .env.example src/.env      # complete SECRET_KEY, JWT_SIGNING_KEY y DB_PASSWORD
python manage.py migrate
python manage.py runserver
```

Django lee las variables de `backend/src/.env`, no de `backend/.env`. `SECRET_KEY` y `JWT_SIGNING_KEY` deben ser distintas y tener al menos 32 bytes.

## Frontend

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev                   # http://localhost:5173
```

El backend de desarrollo no habilita CORS. Si el frontend se sirve desde `:5173`, el navegador bloquea las llamadas a una API en otro origen. Para probar la integración completa use Docker Compose, que publica todo en `http://localhost:8000`.

Todas las variables `VITE_*` quedan visibles en el código compilado: no coloque secretos en ellas.

## Comprobaciones antes de publicar

```bash
# backend
python -m pytest -ra src/apps src/core tests
python manage.py makemigrations --check --dry-run

# frontend
npm run lint && npm run typecheck && npm run test && npm run build
```

Detalle: [estrategia de pruebas](../09-calidad/estrategia-pruebas.md).
