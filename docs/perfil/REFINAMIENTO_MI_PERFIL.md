# Refinamiento de «Mi perfil» (N1–N5) y cierre (C1–C6)

Fecha: 2026-12-11. Estado: aprobado por el responsable e integrado en `develop` (sección 16). **Activo en `:8000` desde el 2026-12-12** (sección 17). `main` no cambia.

> Las secciones 1–15 describen el refinamiento antes del cierre. Donde difieran, mandan las secciones 16 y 17.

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

Solo «Sin accesorio» y «Graduación», con el avatar real del usuario en cada tarjeta. Los otros nueve se eliminaron del código del frontend. El backend también los rechaza desde el cierre (sección 16).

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
- **Catálogo del backend:** resuelto en el cierre (sección 16).
- **Activación en `:8000`:** requiere autorización, respaldo y este orden: (1) `retirar_cuentas_responsable_dependencia` con el código de `develop`, porque la migración `0005` se niega mientras haya cuentas con ese rol y con el código de esta rama el comando falla por columnas inexistentes; (2) `migrate` con el código de esta rama. Cuidado con los PDF que viven en la capa del contenedor del backend.
- **Integración** en `develop`: aprobada y realizada (sección 16).

## 15. Cómo continuar en otra sesión

1. `cd ../sgt-siaaf-perfil-avatar && git status && git log --oneline -6` (rama `feat/perfil-avatar-tematico`).
2. Levantar `:8001` desde la raíz del repositorio principal (configuración local, no versionada):
   `docker compose --env-file .env -f ~/.config/sgt-siaaf/prueba-perfil.compose.yml start`
3. Abrir `http://localhost:8001` (redirige a `http://127.0.0.1:8001`).
4. El backend de prueba lee el código del worktree. Tras cambiar el **frontend**, reconstruir solo su imagen:
   `docker build --target web --build-arg VITE_API_BASE_URL=http://127.0.0.1:8001 -t sgt-siaaf-nginx:prueba-perfil ../sgt-siaaf-perfil-avatar/frontend` y después `docker compose --env-file .env -f ~/.config/sgt-siaaf/prueba-perfil.compose.yml up -d --no-deps nginx`.
5. Verificar: en `frontend/`, `npm run lint && npm run typecheck && npm test && npm run build`; en el backend, `pytest`.
6. Siguiente paso: activar el perfil en `:8000` (sección 16.6), solo con autorización expresa.

## 16. Cierre (2026-12-11)

### 16.1 Accesorios antiguos

- **Valores permitidos** en accesorio y en banner: `graduacion` o «sin accesorio» (`null` o vacío). Cualquier otro da 400 (`accesorio_no_valido` / `banner_no_valido`) y no cambia nada.
- Retirados del backend: `navidad`, `halloween`, `cupido`, `cumpleanos`, `anio_nuevo`, `corona`, `academico`, `san_patricio`, `divertido`. Solo siguen nombrados en la migración histórica `0006`, en la `0008` que los convierte y en las pruebas de rechazo.
- Sin vías alternativas: la subida de foto ignora el accesorio, el modelo lo valida en `choices` y el admin no expone estos campos.

### 16.2 Migraciones y datos

| Migración (`authentication`) | Efecto | Copia de `:8001` | `:8000` |
|---|---|---|---|
| `0006_perfil_foto_accesorio` | Columnas de foto y accesorio | Aplicada | **No aplicada** |
| `0007_perfil_banner` | Columna del banner | Aplicada | **No aplicada** |
| `0008_retirar_accesorios_antiguos` | Los nueve valores pasan a «sin accesorio»; sin DDL | Aplicada | **No aplicada** |

- **Datos antiguos:** no había ninguna cuenta con un accesorio retirado. La copia de `:8001` solo tenía «sin accesorio» y «graduación», y la base de `:8000` no tiene la columna.
- `0008` conserva todos los demás campos (probado). Al revertirla vuelve el esquema, pero no la elección original de cada cuenta, que no se guarda.

### 16.3 Volumen de archivos

- **Defecto:** `media_data` se montaba en `/app/backend/media`, pero Django escribe en `/app/backend/src/media`. Los PDF y las fotos vivían en la capa del contenedor y se perdían al recrearlo.
- **Ruta definitiva:** volumen `media_data` en `/app/backend/src/media`. En Docker se llama `sgt-siaaf_media_data`. Producción ya era correcta.
- **Verificación en `:8000`:** 6910 archivos y 805 958 874 bytes; SHA-256, tamaños, permisos y propietario idénticos antes de copiar, en el volumen y tras dos recreaciones del contenedor. Un archivo nuevo sobrevivió a la recreación. Los documentos de las 33 peticiones con PDF se descargan por la API (200) con un hash presente en el volumen.
- **Fotos:** comprobado en `:8001`; foto, accesorio y banner siguen tras recrear el backend.
- El backend de `:8000` se recreó con **su misma imagen**. Reconstruirlo con el código de `develop` sin migrar lo dejaría sin funcionar.
- Equipos con un contenedor anterior: pasos en `docs/08-infraestructura/docker.md`.

### 16.4 Pruebas

| Verificación | Resultado |
|---|---|
| Backend completo con SQLite, raíz del repositorio montada (equivale al job de CI) | 1384 en verde, 26 omitidas (requieren Docker, PostgreSQL u otro entorno) |
| Backend, `tests/` en PostgreSQL 16 (job de CI) | 51/51 |
| Backend, `src/apps` y `src/core` en PostgreSQL | 12 fallos, **los mismos que en `develop`** (8 pruebas de índices para SQLite y 4 que necesitan la raíz del repositorio); 1322 en verde |
| Frontend: lint, typecheck, build y suite | En verde; 878/878 |
| Recorrido en Chrome en `:8001` | Correcto, con persistencia y sin errores de consola |

### 16.5 Commits y ramas

| Tarea | Responsable | Commit |
|---|---|---|
| C1 Catálogo, migración `0008` y OpenAPI | 7777-C | `85e9c30` |
| C2 Prueba de la migración | JJOC3S | `bf199ad` |
| C3 Pruebas de rechazo por todas las vías | Dan1el17 | `5936aa2` |
| C4 Frontend sin compatibilidad antigua | JuanCalopinoo | `0fc70e5` |
| C5 Documentación de cierre | R0yalCode | commit de esta sección |
| C6 Volumen de archivos | Dan1el17 | `1b995ce` |
| C7 Versión mínima segura de Pillow | 7777-C | commit que añade esta fila |

Acumulado: R0yalCode, JuanCalopinoo y JJOC3S, 9 commits; Dan1el17 y 7777-C, 10.

**C7:** el primer push a `develop` (`54fc622`) pasó CI, pero *Security Checks* falló porque `pillow>=11.0` admitía versiones vulnerables (61 avisos, todos de versiones anteriores a la 13.0.0, que es la instalada). Se fijó `>=13.0.0,<14.0`; `safety` queda en 0.

 La diferencia se compensa en el próximo ciclo.

- `develop` partía de `c56e0a8`, base exacta de la rama: integración con `--no-ff` y sin conflictos. Comprobación: `git fetch && git rev-list --left-right --count develop...origin/develop` (0 0) y `git branch -r --contains 1b995ce`.
- `feat/perfil-avatar-tematico` se conserva como respaldo hasta que el responsable confirme.
- `main`: sin cambios.

### 16.6 Limitación: perfil sin activar en `:8000`

- El responsable **no autorizó** (2026-12-11) desactivar cuentas, cambiar roles, modificar peticiones o requisitos ni aplicar `authentication.0005`. No se aplicó ninguna migración y los datos de la base son idénticos a los del respaldo previo.
- Las columnas del perfil (`0006`–`0008`) dependen de `0005`, que se detiene mientras 11 cuentas conserven el rol `RESPONSABLE_DEPENDENCIA`. Esa dependencia ya estaba en `develop`.
- Hasta entonces, `:8000` sirve el frontend nuevo con el backend anterior: «Mi perfil» muestra los datos, avisa de que la personalización no está disponible y deshabilita «Editar perfil». El perfil completo se prueba en `:8001`.
- Para activarlo, con autorización expresa: respaldo; `retirar_cuentas_responsable_dependencia` con el código de `c56e0a8`; `migrate` con el de `develop`; y reconstruir el backend. Detalle en la sección 14 y en `docs/auditorias/PLAN_EJECUCION_RR_DK010.md` (O1–O8).

## 17. Activación en `:8000` (2026-12-12)

Sustituye a la sección 16.6. El responsable autorizó reemplazar los datos de prueba de `:8000`, incluidas las 11 cuentas `RESPONSABLE_DEPENDENCIA`, y aplicar las migraciones pendientes.

- Respaldo verificado, limpieza, migraciones `authentication.0004`–`0008` y `peticiones.0004`–`0005`, y backend reconstruido con el código nuevo.
- Ninguna cuenta tenía un accesorio retirado: la columna no existía antes de `0006`.
- Foto, accesorio y banner comprobados en `:8000`, también tras recrear el contenedor.
- Cuentas, procedimiento y resultados: `docs/testing/DATASET_PRUEBAS_INSTITUCIONAL.md`.
