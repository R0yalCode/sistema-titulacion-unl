# Matriz de trazabilidad Feature → Interfaz → Componente → Servicio → API

Artefacto del APE 07. Cada fila se comprobó en `develop` `c56e0a8`:

- **Interfaz:** ruta en `frontend/src/app/router.tsx`.
- **Componente:** página y componentes en `frontend/src/features/`.
- **Servicio:** función de `frontend/src/api/endpoints/*.ts` y *hook* de TanStack Query (`features/*/queries.ts`) que la invoca.
- **API:** método y ruta en `backend/src/config/urls.py` (vista y método HTTP permitidos).

## 1. Matriz

| Feature | Interfaz (ruta) | Componente | Servicio | API |
|---|---|---|---|---|
| Inicio de sesión con segundo factor (V-01) | `/login` | `LoginPage`, `LoginForm`, `MfaVerifyStep` | `login`, `verifyMfa` (`api/endpoints/auth.ts`) vía `AuthContext` | `POST /api/v1/auth/login/` · `POST /api/v1/auth/mfa/verify/` |
| Panel del estudiante y seguimiento del trámite (V-02) | `/estudiante` | `StudentDashboardPage`, `SeguimientoTramite`, `ExpedientesCard`, `NotificacionesCard` | `getMiTramite` → `useMiTramite`; `listBandejaEstudiante` → `useBandejaEstudiante`; `listNotificaciones` → `useNotificaciones` | `GET /api/v1/expedientes/mi-tramite/` · `GET /api/v1/expedientes/bandeja/` · `GET /api/v1/notificaciones/` |
| Crear solicitud de titulación (V-03) | `/estudiante/solicitud/nueva` | `NuevaSolicitudPage`, `NuevaSolicitudForm`, `PerfilAcademicoResumen` | `getPerfilAcademico` → `usePerfilAcademico`; `crearExpediente` → `useCrearExpediente` | `GET /api/v1/perfil-academico/` · `POST /api/v1/expedientes/` |
| Expediente y envío (V-04) | `/expedientes/:id` | `ExpedientePage`, `ExpedienteHeader`, `Timeline` | `getExpedienteDetalle` → `useExpedienteDetalle`; `enviarExpediente` → `useEnviarExpediente` | `GET /api/v1/expedientes/{id}/` · `POST /api/v1/expedientes/{id}/enviar/` |
| **FE-04 Carga de documentos PDF (V-05)** | `/expedientes/:id/peticiones` | `PeticionesPage`, `PeticionesTabla` (`DataList`), `CargarDocumentoDialog` (`Modal` + `FileUpload`) | `cargarDocumento` (`api/endpoints/peticiones.ts`, `uploadWithProgress`) → `useCargarDocumento` | `POST /api/v1/peticiones/{id}/documento/` (`multipart/form-data`, campo `archivo`) |
| Solicitar emisión de un documento (V-05) | `/expedientes/:id/peticiones` | `PeticionesTabla`, `SolicitarEmisionDialog` | `solicitarEmision` → `useSolicitarEmision` | `POST /api/v1/peticiones/{id}/solicitar-emision/` |
| Seguimiento y descarga de una petición (V-06) | `/expedientes/:id/peticiones/:peticionId` | `SeguimientoPeticionPage`, `DescargaButton` | `getExpedienteDetalle`; descarga autenticada `lib/download.ts` | `GET /api/v1/expedientes/{id}/` · `GET /api/v1/peticiones/{id}/documento/` |
| Bandeja de trabajo por rol (V-07) | `/bandeja` | `BandejaPage`, `BandejaFilters`, `BandejaTable`, `PanelesInicio` | `listBandejaOperativa` → `useBandejaOperativa` | `GET /api/v1/expedientes/bandeja/` |
| Detalle del funcionario e inicio de verificación (V-08) | `/bandeja/:id` | `DetalleFuncionarioPage` | `getExpedienteDetalle`; `iniciarVerificacion` → `useIniciarVerificacion` | `GET /api/v1/expedientes/{id}/` · `POST /api/v1/expedientes/{id}/iniciar-verificacion/` |
| Verificación del checklist y subsanación | `/bandeja/:id`, `/expedientes/:id` | `ChecklistSection` (`FileUpload` en la subsanación) | `listChecklist` → `useChecklist`; `evaluarChecklist` → `useEvaluarChecklist`; `subsanarChecklist` → `useSubsanarChecklist` | `GET /api/v1/expedientes/{id}/checklist/` · `PUT /api/v1/checklist/{id}/` · `POST /api/v1/checklist/{id}/subsanar/` |
| Observar un expediente | `/expedientes/:id`, `/bandeja/:id` | `ObservarDialog` | `observarExpediente` → `useObservarExpediente` | `POST /api/v1/expedientes/{id}/observar/` |
| Informe y declaratoria de aptitud | `/bandeja/:id` | `ResolucionesSection` (`FileUpload` para la declaratoria) | `emitirInforme` → `useEmitirInforme`; `registrarDeclaratoria` → `useRegistrarDeclaratoria` | `POST /api/v1/informes/` · `POST /api/v1/declaratorias/` |
| Notificaciones internas | `/estudiante/notificaciones`, `/notificaciones` | `NotificacionesPage` | `listNotificaciones`; `marcarNotificacionLeida` → `useMarcarNotificacionLeida` | `GET /api/v1/notificaciones/` · `PATCH /api/v1/notificaciones/{id}/marcar-leida/` |

Todas las rutas autenticadas se renderizan dentro del layout reutilizable `AppShell` (`StudentLayout` o `AppLayout`) y todos los servicios usan el cliente común `api/client.ts`.

## 2. Flujo del APE 07 en detalle

| Nivel | Artefacto |
|---|---|
| Especificación | Vista V-05 en `sgt-siaaf/specs/003-frontend-titulacion/specify.md` y tareas FE-T501…T503 en `tasks.md`; feature FE-04 del mapa de la ACD 6 |
| Diseño | `docs/design.md` §1.4, §2.6 y §3.2 |
| User flow | `docs/ape-07/user-flow/` |
| Prototipo | `docs/ape-07/prototipo/` (estados A y B) |
| Interfaz real | `/expedientes/:id/peticiones` (capturas en `docs/ape-07/evidencias/`) |
| Componentes | `PeticionesPage` → `PeticionesTabla` → `CargarDocumentoDialog` → `FileUpload` + `FileUploadProgress` |
| Regla de interfaz | `features/peticiones/accionesPeticion.ts` (`puedeCargarDocumento`: estados `PENDIENTE`, `SOLICITADO`, `OBSERVADO`, `CARGADO`) |
| Validación en el cliente | `lib/files.ts` (`MAX_PDF_SIZE_BYTES` = 10 MB, MIME, firma `%PDF`) |
| Servicio | `cargarDocumento` → `uploadWithProgress` (`api/client.ts`) |
| API | `POST /api/v1/peticiones/{id}/documento/` → `PeticionViewSet.cargar_documento` |
| Pruebas | `features/peticiones/*.test.tsx`, `api/endpoints/peticiones.test.ts`, `components/ui/FileUpload.test.tsx` |

## 3. Cómo se mantiene la correspondencia

1. **Una feature, un identificador:** la especificación (FE-xx / V-xx) da nombre a la tarea, a la rama y al commit.
2. **El servicio cita el contrato:** cada función de `api/endpoints` documenta en su comentario el endpoint, el método y las respuestas verificadas en el backend real (p. ej. `cargarDocumento`).
3. **Las reglas de interfaz citan al backend:** `accionesPeticion.ts` registra la discrepancia conocida entre la matriz RBAC y el servicio `cargar_documento`, y la interfaz aplica la regla más estricta.
4. **El prototipo usa los mismos nombres:** etiquetas, estados y textos del prototipo coinciden con los de `lib/estados.ts` y del componente real.
5. **Las pruebas protegen la correspondencia:** MSW simula exactamente los endpoints del contrato; si cambia una ruta o un campo, fallan las pruebas del servicio y de la vista.
6. **Discrepancias:** si el código y la documentación no coinciden, manda el código y la diferencia se registra en `SIAAF-KNOWLEDGE/13-TRACEABILITY/DOCUMENT_TRACEABILITY.md`.
