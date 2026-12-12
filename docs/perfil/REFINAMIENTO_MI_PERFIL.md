# Refinamiento de «Mi perfil» (N1–N5)

Fecha: 2026-12-11. Estado: implementado y publicado en la rama; **pendiente de la revisión del responsable**. Sin integrar en `develop` ni en `main`.

## 1. Objetivo

Separar dos experiencias: una vista principal informativa y una interfaz dedicada, «Editar perfil», para la fotografía, el accesorio del avatar y el banner, con un único «Guardar cambios».

## 2. Estado inicial (`ee80217`)

| Funcionalidad | Estado encontrado |
|---|---|
| Fotografía | Real: `PUT`/`DELETE …/perfil/foto/`. Se subía en cuanto se confirmaba el recorte |
| Accesorio | Real: `PATCH …/perfil/`, con diez opciones en la interfaz |
| Banner | No existía en ninguna capa |
| Vista «Mi perfil» | Información y edición mezcladas en una sola página |

Las preferencias se guardan en columnas de `authentication_user` (`foto_perfil`, `foto_perfil_version`, `accesorio_perfil`).

## 3. Rama y autorización

- Rama `feat/perfil-avatar-tematico`, worktree `../sgt-siaaf-perfil-avatar`. Estaba limpia e igual a la remota al empezar.
- El responsable (R0yalCode) autorizó el 2026-12-11 ampliar el backend para el banner y el reparto de la sección 13.
- No autorizado: integrar en `develop` o `main`, y modificar el servicio o la base de datos de `:8000`.

## 4. Archivos

- **Backend** (`backend/src/apps/authentication/`): `domain/banners_perfil.py`, `adapters/migrations/0007_perfil_banner.py` (nuevos); `adapters/models.py`, `adapters/views_perfil.py`, `services/perfil.py`, `tests/test_perfil_api.py`; `backend/openapi.yaml`.
- **Frontend** (`frontend/src/`):
  - `features/perfil/`: `EditarPerfilPage` (nuevo), `MiPerfilPage` (rehecho), `mensajes.ts` (nuevo), `queries.ts`, `index.ts`.
  - `components/perfil/`: `CabeceraPerfil`, `BannerPerfil`, `SelectorBanner`, `SelectorVisual` (nuevos), `SelectorAccesorio` (rehecho).
  - `lib/banners.ts`, `assets/banners/graduacion.svg` (nuevos), `lib/accesorios.ts`, `api/endpoints/perfil.ts`, `app/router.tsx`, `mocks/fixtures.ts`, texto de ayuda de `components/ui/RecorteFotografia.tsx`.
  - Eliminados: nueve SVG de `assets/accesorios/`.

## 5. Componentes

- **Reutilizados:** `UserAvatar`, `RecorteFotografia`, `Modal`, `useConfirm`, `Card`, `Button`, `Alert`, `Breadcrumbs`, `Spinner`, iconos y tokens existentes. Sin dependencias nuevas.
- **Creados:** `CabeceraPerfil` (banner, avatar, nombre, rol y correo; la comparten la vista principal y la vista previa), `BannerPerfil`, `SelectorVisual` (tarjetas sobre radios nativos) y `SelectorBanner`.

## 6. Vista principal (`/estudiante/perfil` y `/perfil`)

Cabecera de identidad con «Editar perfil», «Datos de la cuenta» (nombre completo, correo, cédula y rol, de solo lectura) y «Seguridad de la cuenta» (contraseña por correo y 2FA). No contiene controles de edición. Si el servidor no ofrece el perfil (404), usa los datos de la sesión y deshabilita «Editar perfil»; otros errores se muestran con reintento.

## 7. Edición (`/estudiante/perfil/editar` y `/perfil/editar`)

- Vista previa permanente (lateral en escritorio, arriba en pantallas estrechas).
- Nada se envía hasta «Guardar cambios», que está deshabilitado si no hay cambios.
- «Cancelar» vuelve a la vista principal; si hay cambios, pide confirmación.
- Al guardar: estado de carga, y aviso de éxito y regreso **solo** tras la respuesta del servidor.
- La fotografía y la personalización son dos peticiones. Si la primera se guarda y la segunda falla, se indica así y el reintento envía solo lo pendiente.

## 8. Fotografía y recorte

JPEG, PNG o WebP de hasta 5 MB; se comprueban tipo, tamaño y firma en el navegador y, de forma definitiva, en el servidor. El recorte (arrastre, botones y zoom) muestra el círculo en tiempo real. El resultado aparece en la vista previa, con el nombre del archivo en texto discreto. «Recuperar la anterior» o «Descartar selección» deshacen la elección. «Quitar fotografía» también se aplica al guardar.

## 9. Accesorio del avatar

Solo «Sin accesorio» y «Graduación», con el avatar real del usuario en cada tarjeta. Los otros nueve se eliminaron del código del frontend. El catálogo del backend los conserva (ver sección 14); una cuenta que tenga uno guardado se muestra sin accesorio.

## 10. Banner

Solo «Sin accesorio» (degradado institucional) y «Graduación». **Persistencia real**: columna `banner_perfil` (migración `0007`, solo `AddField`, reversible). Se muestra en «Mi perfil» y en la vista previa; los paneles de inicio no cambian.

## 11. Endpoints

| Método y ruta | Uso |
|---|---|
| `GET /api/v1/auth/perfil/` | Datos propios, ahora con `banner` |
| `PATCH /api/v1/auth/perfil/` | `{"accesorio": id\|null, "banner": id\|null}`: uno o ambos, todo o nada; 400 `accesorio_no_valido` / `banner_no_valido` |
| `GET`/`PUT`/`DELETE /api/v1/auth/perfil/foto/` | Sin cambios |

## 12. Pruebas (2026-12-11)

| Verificación | Resultado |
|---|---|
| Backend, suite completa en SQLite | 1060/1060 |
| Frontend: `lint`, `typecheck`, `build` | En verde |
| Frontend, suite completa | 116 archivos, 878/878 |
| Migración `0007` en PostgreSQL 16 (copia de prueba) | Aplicada, revertida y reaplicada; `makemigrations --check` sin cambios |
| Accesibilidad automática (axe, jsdom) | Sin infracciones en la vista principal, el editor y los selectores. No mide el contraste |
| Chrome headless contra el backend real de `:8001`, cuenta ficticia | Vista principal sin controles de edición; editor; rechazo de SVG y de > 5 MB; recorte; nada enviado antes de guardar; cancelar; guardar; persistencia tras recargar; vuelta a «sin accesorio» y sin foto; sin errores de consola |
| Anchos 1366, 820 y 390 px | Sin desbordamiento horizontal a 820 y 390; revisión visual de capturas |
| `:8000` | 200 en `/` y `/health/`; mismos contenedores; base sin migrar (`0003`) |

**No ejecutado:** la suite backend en PostgreSQL (solo la migración), otros navegadores y lectores de pantalla reales.

## 13. Commits y autores

Modalidad: implementación centralizada (DK-010, enmienda 2026-11-11; RG-001). El autor Git es el responsable de la tarea; committer, R0yalCode.

| Tarea | Responsable | Commit |
|---|---|---|
| N1 Persistencia y API del banner | JuanCalopinoo | `d7fc721` |
| N2 Accesorios y selector visual | 7777-C | `40f50f1` |
| N3 Componente del banner y cliente de la API | JJOC3S | `1ec7575` |
| N4 Página «Editar perfil» | Dan1el17 | `6b61dc3` |
| N5 Vista principal, verificación y documentación | R0yalCode | commit de este documento |

Acumulado desde RG-001 en esta línea de trabajo: los cinco integrantes pasan de 7 a 8 commits.

## 14. Problemas encontrados y pendientes

- **Corregidos durante la revisión visual:** laurel del banner cortado, birretes superpuestos en la vista compacta y correo partido en dos líneas.
- **Catálogo del backend:** sigue aceptando los nueve accesorios retirados. Reducirlo exige decidir qué hacer con las cuentas que los tengan guardados.
- **Activación en `:8000`:** requiere autorización, respaldo y este orden: (1) `retirar_cuentas_responsable_dependencia` con el código de `develop`, porque la migración `0005` se niega mientras haya cuentas con ese rol y con el código de esta rama el comando falla por columnas inexistentes; (2) `migrate` con el código de esta rama. Cuidado con los PDF que viven en la capa del contenedor del backend.
- **Integración** en `develop`: solo tras la aprobación expresa del responsable.

## 15. Cómo continuar en otra sesión

1. `cd ../sgt-siaaf-perfil-avatar && git status && git log --oneline -6` (rama `feat/perfil-avatar-tematico`).
2. Levantar `:8001` desde la raíz del repositorio principal (configuración local, no versionada):
   `docker compose --env-file .env -f ~/.config/sgt-siaaf/prueba-perfil.compose.yml start`
3. Abrir `http://localhost:8001` (redirige a `http://127.0.0.1:8001`).
4. El backend de prueba lee el código del worktree. Tras cambiar el **frontend**, reconstruir solo su imagen:
   `docker build --target web --build-arg VITE_API_BASE_URL=http://127.0.0.1:8001 -t sgt-siaaf-nginx:prueba-perfil ../sgt-siaaf-perfil-avatar/frontend` y después `docker compose --env-file .env -f ~/.config/sgt-siaaf/prueba-perfil.compose.yml up -d --no-deps nginx`.
5. Verificar: en `frontend/`, `npm run lint && npm run typecheck && npm test && npm run build`; en el backend, `pytest`.
6. Siguiente paso: aplicar las observaciones del responsable o, con su aprobación, integrar en `develop` con `--no-ff`.
