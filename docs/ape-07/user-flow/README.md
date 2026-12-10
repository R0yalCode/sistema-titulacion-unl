# User flow — Cargar un documento de titulación

Artefacto del APE 07 (paso 1 del enunciado). Diagrama: [`user_flow.png`](user_flow.png) (fuente vectorial [`user_flow.svg`](user_flow.svg), generada por [`generar_user_flow.py`](generar_user_flow.py)).

Recorrido verificado en `develop` `c56e0a8` contra el código real: `features/peticiones/PeticionesPage.tsx`, `PeticionesTabla.tsx`, `CargarDocumentoDialog.tsx`, `components/ui/FileUpload.tsx`, `lib/files.ts` y `api/endpoints/peticiones.ts`.

## Ficha del flujo

| Elemento | Valor |
|---|---|
| Feature | FE-04, carga de documentos PDF de una petición documental (vista V-05) |
| Actor | Estudiante (rol `ESTUDIANTE`), propietario del expediente |
| Objetivo | Registrar el PDF de un requisito como nueva versión vigente de su petición documental |
| Punto de entrada | Portal del estudiante (`/estudiante`) → menú lateral «Documentos» |
| Pantalla 1 | «Peticiones documentales» (`/expedientes/:id/peticiones`): `DataList` con un elemento por requisito, `StatusBadge` y acciones según el estado |
| Pantalla 2 | Diálogo «Cargar documento» (`Modal` + `FileUpload`): selección, validación, vista previa, confirmación y progreso |
| Endpoints | `GET /api/v1/expedientes/{id}/` (lista de peticiones) · `POST /api/v1/peticiones/{id}/documento/` (`multipart/form-data`, campo `archivo`) |
| Estado de éxito | Respuesta 201: la tarjeta del archivo pasa a «completado», se muestra el aviso «Documento cargado (versión N).» y la petición queda en «Cargado» |

## Pasos

| # | Acción del estudiante | Respuesta del sistema | Estado |
|---|---|---|---|
| 1 | Inicia sesión (credenciales + segundo factor) | Redirige a `/estudiante` dentro de `AppShell` | — |
| 2 | Elige «Documentos» en el menú lateral | `GET /api/v1/expedientes/{id}/`; muestra `Skeleton` «Cargando peticiones…» | Carga |
| 3 | — | Si falla: `QueryErrorView` (403 sin permiso, 404 no encontrado, 5xx con «Reintentar») | Error |
| 4 | Revisa la lista | Cada requisito muestra su estado; «Cargar documento» solo aparece en `PENDIENTE`, `SOLICITADO`, `OBSERVADO` o `CARGADO` | — |
| 5 | Pulsa «Cargar documento: *requisito*» | Abre el diálogo con la pista «Solo archivos PDF de hasta 10 MB.» | — |
| 6 | Arrastra o selecciona un PDF | Valida en el cliente extensión, tipo MIME, firma `%PDF` y tamaño ≤ 10 MB | — |
| 7 | — | Si no es válido: mensaje junto al archivo (p. ej. «El archivo debe pesar como máximo 10 MB.»); no se envía nada | Error |
| 8 | Revisa la vista previa y marca la confirmación | Habilita «Cargar documento» solo con el archivo revisado | — |
| 9 | Pulsa «Cargar documento» | `POST /api/v1/peticiones/{id}/documento/`; progreso real y botón «Subiendo…» deshabilitado | Carga |
| 10 | — | 201: confirmación y aviso de éxito; la lista se actualiza | Éxito |
| 11 | — | 400/403/404/5xx: mensaje comprensible en la tarjeta del archivo con «Reintentar» | Error |
| 12 | — | 401: la sesión expiró; se cierra y se muestra `/sesion-expirada` | Error |

## Regenerar el diagrama

```bash
python3 docs/ape-07/user-flow/generar_user_flow.py
google-chrome --headless=new --hide-scrollbars --force-device-scale-factor=2 \
  --window-size=1500,1630 --screenshot=docs/ape-07/user-flow/user_flow.png \
  "file://$PWD/docs/ape-07/user-flow/user_flow.svg"
```
