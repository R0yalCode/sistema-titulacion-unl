---
title: "Arquitectura del frontend"
---

# Arquitectura del frontend

## Stack

| Capa | Tecnología |
|---|---|
| UI | React 19 + TypeScript 5.9 (estricto) |
| Build | Vite 8 |
| Datos servidor | TanStack Query 5 (`staleTime` 30 s, retry solo 5xx) |
| Routing | react-router-dom 7 (lazy loading por página) |
| Estilos | CSS Modules + tokens (`src/styles/tokens.css`) |
| Pruebas | Vitest + Testing Library + MSW + vitest-axe |
| Calidad | ESLint 9 (flat, regla anti-imports-entre-features), `tsc -b` |

## Estructura

```
frontend/src/
├── app/          # router, providers, App, 404
├── api/          # client (fetch + JWT + timeout), errors, endpoints/
├── auth/         # AuthContext, guards, jwt (decode+exp), storage (sessionStorage)
├── components/
│   ├── ui/       # componentes base (Button, Table, Modal, FileUpload…)
│   ├── layout/   # AppLayout, Header, Sidebar, DemoBanner, SkipLink
│   ├── errors/   # páginas y vistas de error
│   ├── perfil/   # avatar y cabecera con la foto del campus
│   └── feedback/ # ErrorBoundary, ToastProvider
├── features/     # una carpeta por funcionalidad: landing, auth, dashboard, solicitud…
├── lib/          # env, files (validación PDF), logger, apiErrorPresentation
├── mocks/        # MSW handlers (solo para pruebas)
├── styles/       # tokens.css, global.css
└── test/         # setup (MSW + axe), renderWithProviders
```

## Rutas y guards

| Ruta | Vista | Acceso |
|---|---|---|
| `/` | Página pública; con sesión, redirige al inicio del rol | Público |
| `/login` | Ingreso y segundo factor | Público |
| `/recuperar-contrasena`, `/restablecer-contrasena` | Recuperación de la contraseña | Público |
| `/restablecer-2fa`, `/restablecer-2fa/confirmar` | Restablecimiento del segundo factor | Público |
| `/sesion-expirada` | Aviso de sesión expirada (401) | Público |
| `/estudiante`, `/estudiante/solicitud/nueva` | Panel y nueva solicitud | ESTUDIANTE |
| `/estudiante/notificaciones`, `/estudiante/mensajes/:id?`, `/estudiante/perfil[/editar]` | Avisos, mensajes y perfil | ESTUDIANTE |
| `/expedientes/:id`, `/expedientes/:id/peticiones[/:peticionId]` | Expediente, requisitos y seguimiento | Con sesión |
| `/bandeja`, `/bandeja/:id` | Bandeja y detalle del funcionario | Roles operativos |
| `/notificaciones`, `/mensajes/:id?`, `/perfil[/editar]` | Avisos, mensajes y perfil | Roles operativos |
| `/no-habilitado` | Rol sin permiso para la ruta | Con sesión |
| `*` | Página no encontrada | Público |

Redirección post-login: `ESTUDIANTE → /estudiante`; roles operativos → `/bandeja` (`src/auth/redirect.ts`).

## Manejo de sesión y errores

- Access token en `sessionStorage` (`sgt.access`); expiración validada al decodificar el JWT.
- Handler global de 401: cierra sesión, limpia la caché de Query y muestra `/sesion-expirada`.
- `ApiError` normaliza 400/401/403/404/409/412/422/428/429/500/502/503/504 y errores de campo DRF; `apiErrorPresentation` los mapea a estados de UI (404→`NotFoundState`, 403→`ForbiddenState`, 5xx→"Servicio no disponible").

## Limitaciones

- No hay renovación automática del token: al caducar se vuelve a ingresar.
- La bandeja no tiene búsqueda en el servidor; los filtros actúan sobre la página cargada.

Diseño visual: [design system](../frontend/DESIGN_SYSTEM.md) y [páginas de error](../frontend/ERROR_PAGES.md).
