# Frontend de SGT-SIAAF

Aplicación web en React y TypeScript que consume la API REST del sistema. Para levantar el proyecto completo, siga el [README principal](../README.md).

## Desarrollo

Requiere Node.js 24, la versión que usa CI.

```bash
npm ci
cp .env.example .env
npm run dev
```

La aplicación queda en `http://localhost:5173`. Sirve para trabajar en la interfaz: el backend de desarrollo no habilita CORS, así que el navegador bloquea desde ahí las llamadas a la API. Para probar la integración, use Docker Compose, que publica todo en `http://localhost:8000`.

## Variables de entorno

| Variable | Obligatoria | Uso |
|---|---|---|
| `VITE_API_BASE_URL` | Sí | Origen de la API, sin barra final. Si falta, la aplicación muestra un error de configuración |
| `VITE_DEMO_MODE` | No | `true` muestra el aviso «Entorno de demostración» |
| `VITE_USE_MOCKS` | No | Reservada; los datos simulados solo se usan en las pruebas |
| `VITE_APP_NAME` | No | Nombre de la aplicación. Por defecto, `SGT-SIAAF` |

Se incluyen en el código que recibe el navegador: no ponga secretos en ellas.

## Comandos

| Comando | Uso |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run lint` | ESLint |
| `npm run typecheck` | Comprobación de tipos |
| `npm run test` | Pruebas con Vitest y Testing Library |
| `npm run test:coverage` | Pruebas con cobertura |
| `npm run build` | Compilación de producción en `dist/` |

## Estructura

```text
src/
├── api/          Cliente HTTP y endpoints
├── app/          Rutas y proveedores
├── auth/         Sesión y protección de rutas por rol
├── components/   Componentes comunes: interfaz, estructura y errores
├── features/     Una carpeta por funcionalidad
├── lib/          Utilidades
├── mocks/        Respuestas simuladas para las pruebas (MSW)
├── styles/       Tokens y estilos globales
└── test/         Configuración de las pruebas
```

## Más información

- [Arquitectura del frontend](../docs/02-arquitectura/arquitectura-frontend.md)
- [Design system](../docs/frontend/DESIGN_SYSTEM.md)
- [Páginas de error](../docs/frontend/ERROR_PAGES.md)
- [Mascotas y su procedencia](docs/assets-mascotas.md)
