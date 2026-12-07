# Auditoría técnica y funcional del rol `RESPONSABLE_DEPENDENCIA`

| Campo | Valor |
|---|---|
| Fecha | 2026-12-06 |
| Tipo | Auditoría de solo lectura. No se modificó código, base de datos, cuentas, permisos ni ramas |
| Código de referencia | `origin/develop` @ `eb9ddd7` (2026-12-03). También se contrastó `origin/main` @ `d04094e` |
| Base de datos consultada | Contenedor `sgt-siaaf-backend-1` (entorno de desarrollo de `:8000`), solo consultas de lectura |
| Pruebas ejecutadas | 9 archivos de pruebas del backend relacionados con el rol, sobre una copia de `develop` en un contenedor desechable con SQLite (sin red y sin tocar la base real): **234 passed** |
| Estado | Informe entregado. **No se implementa ningún cambio hasta que haya una autorización expresa** |

> **Nota de método.** La rama de trabajo actual (`feat/dashboard-estudiante`, HEAD `27289fa`) está desfasada respecto a `develop` y tiene muchos archivos modificados o sin seguimiento. Por eso, todas las rutas y líneas de este informe se refieren a `origin/develop`, salvo que se indique otra cosa.

---

## 1. Resumen ejecutivo

- **Qué hace realmente.** `RESPONSABLE_DEPENDENCIA` **no concede ninguna operación**. No tiene ninguna celda en `RBAC_MATRIX` y su ámbito es `SCOPE_DENEGADO`. Quien inicia sesión con este rol solo ve la pantalla `/no-habilitado`. Aun así, el valor **sí se usa como dato**:
  1. Es la *dependencia emisora* (`dependencia_emisora` / `rol_emisor_sugerido`) de **3 de los 5 requisitos** del Art. 235: prácticas o vinculación, idioma B1 y Tesorería.
  2. Sirve para elegir el **destinatario** de la notificación "Solicitud de emisión" de esos requisitos.
  3. Sus usuarios reciben una **copia de la declaratoria de aptitud**.

  Las 24 notificaciones que hoy tienen estos usuarios **no se pueden leer**: `GET /api/v1/notificaciones/` responde 403 para este rol.
- **Origen.** No fue un accidente. El rol figura en la especificación 001 aprobada (`specify.md` §6.1, "8 roles institucionales confirmados"), que añadió R0yalCode en `6311999`. Dan1el17 lo implementó en `795d6a7` (T001-T014). Pero la propia spec era **incoherente**: enumera 8 roles y su matriz de permisos (§6.2) solo tiene **7 columnas**, sin este rol. El código siguió la matriz al pie de la letra, y de ahí viene el "rol sin permisos".
- **Sobre la premisa de los "siete roles".** La constitución técnica **no** enumera siete roles: describe *actores genéricos* e incluye explícitamente al "**Responsable de dependencia**" (`constitution.md:326`). La lista de siete roles proviene de la §6.2 de la spec 001, de `003/clarify.md` CL-07 y de los planes de KPI.
- **¿Es indispensable?** Como **rol de autorización**, no: no autoriza nada. Como **concepto funcional** (la unidad que emite un certificado), sí: el catálogo, las peticiones y la notificación de emisión dependen de él.
- **Recomendación: MANTENER COMO CONCEPTO FUNCIONAL (Alternativa B).** Se deja de tratarlo como rol de autorización, pero la "dependencia emisora" se conserva como dato propio, desacoplado del enum de roles. Eliminarlo sin más (Alternativa A) **rompería la solicitud de emisión** de 3 de los 5 requisitos (`UsuarioEmisorNoEncontradoError`) y dejaría inválidos 24 registros de peticiones y 3 del catálogo.

---

## 2. Origen histórico del rol

| Commit | Fecha | Autor (Git) | Qué aportó |
|---|---|---|---|
| `22b3165` | 2026-10-09 | Royel | Commit inicial. **No** contiene el rol |
| `6311999` | 2026-10-21* | R0yalCode `<royel.jima@unl.edu.ec>` | "initial project structure": añade `constitution.md` y los specs 001 (`specify.md`, `plan.md`, `tasks.md`, `clarify.md`). Introduce el **concepto** y los "8 roles" |
| `795d6a7` | 2026-10-20* | Dan1el17 `<steeven.pardo@unl.edu.ec>` | "T001-T014: … JWT/RBAC/IDOR …": **primera aparición en código** |
| `f45717e` | 2026-10-21 | Dan1el17 | "T015-T039": migración `peticiones/0001` (enum en `dependencia_emisora` y `rol_emisor_sugerido`), `0002_catalogo_base_art235.py` (3 requisitos asignados al rol), `solicitar_emision.py`, `declarar_aptitud.py` |

\* `6311999` es padre de `795d6a7` aunque su fecha sea posterior. Es un desfase de reloj entre los equipos; el orden topológico real es `6311999` → `795d6a7`. Los dos son ancestros de `develop` y de `main`.

**Archivos que `795d6a7` creó con el rol:**

- `backend/src/apps/authentication/adapters/models.py`: constante `ROLE_RESPONSABLE_DEPENDENCIA` y entrada en `ROLE_CHOICES`.
- `.../migrations/0001_initial.py`: `choices` de `Role.name`.
- `.../management/commands/seed_initial_data.py`: cuenta demo `responsable_practicas`.
- `core/adapters/scope_filter.py`: `"RESPONSABLE_DEPENDENCIA": SCOPE_DENEGADO`.
- `apps/authentication/tests/test_rbac_permissions.py`: pruebas de mundo cerrado (denegación total).

Las referencias posteriores (de 7777-C, JuanCalopinoo, R0yalCode, JJOC3S y otros, de `8e1e1a2` en adelante) **solo documentan o prueban** la brecha. Ninguna amplió sus permisos.

## 3. Justificación de su incorporación

**Existe justificación documental. No existe un ADR específico.**

| Fuente | Qué dice |
|---|---|
| `sgt-siaaf/.specify/memory/constitution.md:326` (= `specs/001/constitucion.md:355`) | Actor "**Responsable de dependencia**: ve la bandeja de su dependencia, atiende las peticiones que le corresponden, registra observaciones y carga o sustituye documentos conforme a permisos". La misma sección (§5) advierte que "los roles exactos… deberán validarse antes de convertirse en reglas definitivas" |
| `specs/001/specify.md:150` | "`RESPONSABLE_DEPENDENCIA`: Roles **opcionales** de unidades emisoras (Tesorería, Idiomas, Prácticas) que atienden peticiones específicas" |
| `specs/001/specify.md:153-167` (§6.2) | Matriz con **7 columnas**: el rol **no aparece**. Esta es la causa raíz de que no tenga celdas RBAC |
| `specs/001/clarify.md` **DEC-02** | "Opción A": en el MVP cargan los certificados el estudiante o la Secretaría de Carrera, y se mantiene la arquitectura desacoplada "para habilitar **roles emisores específicos (Opción B)** en incrementos futuros". Esto explica por qué el rol quedó sin permisos *a propósito* en el MVP |
| `specs/001/tasks.md:227`, `:284` | T006 (modelo de usuario con los 8 roles) y T011 (seed `responsable_practicas`) |
| `docs/planificacion-backend/REGISTRO_DECISIONES_TECNICAS.md:86` **DP-07** | Decisión **pendiente**: "Modelado de 'dependencia' para RESPONSABLE_DEPENDENCIA (hoy el dominio de `dependencia_emisora` son los roles)", con la propuesta "Catálogo de dependencias + asignación usuario↔dependencia" |
| `SIAAF-KNOWLEDGE/00-CORE/DECISIONS_LOG.md:21` **DK-007** | Se registra como brecha "RBAC vacío de RESPONSABLE_DEPENDENCIA", **sin corregir** |
| `SIAAF-KNOWLEDGE/05-EXECUTION/BLOCKED_TASKS.md:42` **GAP-RBAC-01** | "Sin permisos, aunque emite 3 de los 5 requisitos" |
| `specs/003/clarify.md:73` (CL-07), `:152` (INC-03); `specify.md:81`, `:141` | El frontend lo tipa pero lo declara **no soportado** |

**Conclusión: fue una incorporación deliberada**, respaldada por la constitución y la spec 001, y pensada como "rol opcional" para una fase posterior (Opción B de DEC-02). Su estado actual se explica por una **incoherencia de la spec 001** (8 roles frente a una matriz de 7) y por la decisión **DP-07, que nunca se tomó**. El concepto funcional es el mismo que el "Responsable de dependencia" de la constitución.

## 4. Inventario de archivos y referencias (`origin/develop`)

### 4.1 Backend: código de aplicación

| Archivo:línea | Tipo | Uso |
|---|---|---|
| `backend/src/apps/authentication/adapters/models.py:14`, `:24` | Constante y enum | `ROLE_RESPONSABLE_DEPENDENCIA`; entrada en `ROLE_CHOICES` (de la que también dependen los campos de `peticiones`) |
| `backend/src/core/adapters/scope_filter.py:49` | Ámbito | `SCOPE_DENEGADO` (mundo cerrado) |
| `backend/src/apps/expedientes/adapters/views.py:354`, `:364` | Bandeja | `MAPA_INTERVENCION_POR_ROL["RESPONSABLE_DEPENDENCIA"] = ()` |
| `backend/src/apps/notificaciones/services/notification_service.py:308` | Destinatarios | Copia de la declaratoria a DECANO, DIRECTOR_CARRERA y RESPONSABLE_DEPENDENCIA de la facultad (`notificar_declaratoria_emitida`) |
| `backend/src/apps/resoluciones/services/declarar_aptitud.py:72` (usado en `:98`) | Destinatarios | Ídem, en el flujo real de declaratoria. Es el que generó las 5 copias que existen en la BD |
| `backend/src/apps/peticiones/services/solicitar_emision.py:90`, `:105-133` | **Destinatario, indirecto** | `obtener_usuario_emisor(peticion.dependencia_emisora, …)` busca un usuario **con ese rol**. Para `RESPONSABLE_DEPENDENCIA` no filtra por carrera ni facultad (`:118-121`): toma el primero del sistema. Si no hay ninguno, lanza `UsuarioEmisorNoEncontradoError` |
| `backend/src/apps/peticiones/adapters/models.py:50`, `:84` | **Campos de dominio** | `rol_emisor_sugerido` y `dependencia_emisora` usan `choices=ROLE_CHOICES` |
| `backend/src/apps/expedientes/services/crear_expediente.py:206`; `verificacion/services/evaluar_checklist.py:229` | Copia de dato | `dependencia_emisora = requisito.rol_emisor_sugerido` |
| `backend/src/apps/peticiones/adapters/views.py:110` | Ámbito "asignado" | `scope_asignado_field = "dependencia_emisora"`: solo funciona porque el valor coincide con un nombre de rol |
| `backend/src/apps/peticiones/adapters/serializers.py:36`, `:48`, `:75`; `expedientes/adapters/serializers.py:20`; `expedientes/services/resumen_estudiante.py:197`; `peticiones/adapters/admin.py:30-34` | Exposición del dato | `dependencia_emisora` y `dependencia_emisora_display` en la API y el admin |
| `backend/src/apps/authentication/adapters/management/commands/seed_initial_data.py:60` | Seed | Cuenta `sgtdemo.responsable_practicas` |
| `backend/src/apps/entorno_pruebas/dataset.py:29`, `:42`, `:113` | Dataset sintético | El rol forma parte de `ROLES`; 10 cuentas; ámbito de facultad "solo para orientar a quién se notifica" |
| `backend/src/apps/entorno_pruebas/adapters/management/commands/seed_sgt_siaaf.py:334` | Dataset | Distingue `dependencia_emisora == "SECRETARIA_CARRERA"` frente al resto |

**Recursos de `RBAC_MATRIX` en `backend/src/apps/authentication/adapters/permissions.py:24-130`**: `notificaciones`, `expedientes`, `expedientes:enviar`, `expedientes:mi_tramite`, `perfil_academico`, `expedientes:iniciar_verificacion`, `peticiones`, `peticiones:documento`, `checklist`, `expedientes:observar`, `informes`, `declaratorias` y `catalogos:requisitos`. **Ninguno incluye `RESPONSABLE_DEPENDENCIA`** (0 coincidencias en el archivo).

### 4.2 Backend: migraciones (no se pueden editar; solo se puede añadir migraciones nuevas)

| Archivo:línea | Contenido |
|---|---|
| `backend/src/apps/authentication/adapters/migrations/0001_initial.py:44` | `choices` de `Role.name` |
| `backend/src/apps/peticiones/adapters/migrations/0001_initial.py:56`, `:107` | `choices` de `rol_emisor_sugerido` y `dependencia_emisora` |
| `backend/src/apps/peticiones/adapters/migrations/0002_catalogo_base_art235.py:23`, `:29`, `:41` | Siembra de `ART235-02-PRACTICAS-VINCULACION`, `ART235-03-IDIOMA-B1` y `ART235-05-TESORERIA` con este emisor |

El registro `Role` en sí no lo crea ninguna migración: lo crean los seeds (`get_or_create`).

### 4.3 Backend: contrato OpenAPI

- `backend/openapi.yaml:1523`, `:1533`: enum `RolEmisorSugeridoEnum` / `DependenciaEmisoraEnum` (generado a partir de `ROLE_CHOICES`).

### 4.4 Frontend

| Archivo:línea | Uso |
|---|---|
| `frontend/src/auth/roles.ts:12` | Solo un comentario. El rol queda **fuera** de `OPERATIONAL_ROLES` y de `ROLES_CON_NOTIFICACIONES` |
| `frontend/src/lib/estados.ts:56` | Etiqueta legible "Responsable de dependencia" para mostrar la **dependencia emisora** (`nombreRol`) |
| `frontend/src/auth/redirect.ts:11-13` | No lo nombra: cualquier rol sin ruta conocida va a `/no-habilitado` |
| `frontend/src/components/layout/AppLayout.tsx:43` | Un rol sin capacidades solo ve "Estado de mi acceso" |
| `frontend/src/features/peticiones/PeticionesTabla.tsx:45`, `:57`; `features/expediente/PeticionesSection.tsx:24`; `features/peticiones/SeguimientoPeticionPage.tsx:111`; `features/peticiones/SolicitarEmisionDialog.tsx:22` | Muestran `dependencia_emisora`. El diálogo enseña el **código en bruto** ("Se solicitará a RESPONSABLE_DEPENDENCIA…") |
| `frontend/src/features/peticiones/accionesPeticion.ts:40` | `puedeCargarDocumento(roles, estado, dependenciaEmisora)`: no concede nada a este rol |
| `frontend/src/mocks/fixtures.ts:130` | La fixture usa `dependencia_emisora: 'TESORERIA'`, un valor que **no existe** en el backend (es una inconsistencia del mock) |

**No tiene interfaz propia**: no hay menús, rutas, guardas, componentes ni botones exclusivos. El frontend lo trata como un rol no reconocido.

### 4.5 Pruebas

| Archivo:línea | Qué afirma |
|---|---|
| `backend/src/apps/authentication/tests/test_rbac_permissions.py:183`, `:235`, `:279`, `:351` | Mundo cerrado: denegación en `expedientes`, `declaratorias` y `checklist`; 403 en el sandbox; ámbito vacío |
| `backend/src/apps/expedientes/tests/test_bandeja_expedientes.py:155-158` | Bandeja → 403 |
| `backend/src/apps/expedientes/tests/test_idor_isolation_expediente.py:186-189` | Detalle de expediente → 403 |
| `backend/src/apps/expedientes/tests/test_iniciar_verificacion.py:340` | Parametrización de roles sin celda → 403 |
| `backend/src/apps/expedientes/tests/test_mi_tramite.py:87` | Parametrización: solo ESTUDIANTE → 403 para el resto |
| `backend/src/apps/academico/tests/test_perfil_academico_endpoint.py:125` | Ídem para el perfil académico |
| `backend/src/apps/notificaciones/tests/test_ambito_notificaciones.py:199`, `:226` | Un rol sin celda no amplía el ámbito; 403 en el listado |
| `backend/src/apps/peticiones/tests/test_descargar_documento.py:263`, `:271` | Usa el valor como `rol_emisor_sugerido` y `dependencia_emisora` de una petición de prueba |
| `backend/src/apps/entorno_pruebas/tests/test_mfa_dataset.py:37`, `:46` | Cuenta del dataset: `/notificaciones/` → 403 |
| `backend/tests/e2e/test_full_workflow.py:98-99` | Fixture `rol_responsable_dependencia` (crea el `Role`) |
| `frontend/src/components/layout/AppLayout.test.tsx:100-101` | Un rol sin capacidades solo ve el estado de su acceso |
| `frontend/src/features/asistente/AsistenteFlotante.test.tsx:204` | Ruta `/no-habilitado` para este rol |

### 4.6 Documentación (solo menciones; no hay que cambiar código)

- **Especificaciones (intocables según `CLAUDE.md`)**: `sgt-siaaf/specs/001-tramite-titulacion/{specify.md:150, plan.md:38, tasks.md:227, constitucion.md:355}`, `sgt-siaaf/.specify/memory/constitution.md:326` y `sgt-siaaf/specs/003-frontend-titulacion/{clarify.md:73,152,239; specify.md:46,81,139,141}`.
- **Repositorio**: `README.md:416`, `:564`; `CLAUDE.md:146`; `docs/02-arquitectura/c4/contexto.md`; `docs/03-modulos/modulo-core.md`; `docs/06-seguridad/autorizacion.md`; `docs/autenticacion/flujo-autenticacion.md`; `docs/auditoria-backend/` (`MATRIZ_PERMISOS_ROLES.md` con 9 menciones, `AUDITORIA_SEGURIDAD.md`, `INFORME_TECNICO_BACKEND.md`, `INFORME_FINAL_VALIDACION.md` y `seguridad/*`); `docs/auditoria/INFORME_AUDITORIA_TECNICA.md`; `docs/indicadores/INFORME_DISENO_KPI.md`; `docs/planificacion-backend/*` (DP-07 y planes de KPI); `docs/sprint-S1/*`.
- **Bóveda `SIAAF-KNOWLEDGE/`**: 28 notas, entre ellas `02-BACKEND/PERMISSIONS_ROLES.md:25,57`, `12-DEGREE-PROCESSES/REQUESTS_AND_APPLICATIONS.md:19-32`, `05-EXECUTION/BLOCKED_TASKS.md:42`, `00-CORE/DECISIONS_LOG.md:21`, `13-TRACEABILITY/DOCUMENT_TRACEABILITY.md:30` (C-15) y las fuentes originales de `DOCUMENTATION-PART-2` (matrices de acciones rápidas y de KPI).

## 5. Funcionalidades reales

| Capacidad | ¿Existe? | Evidencia |
|---|---|---|
| Iniciar sesión (JWT + MFA) | Sí | La autenticación no depende de la matriz RBAC. Las cuentas son válidas |
| Ver expedientes, bandeja o detalle | **No** (403) | `test_bandeja_expedientes.py:155`, `test_idor_isolation_expediente.py:186` |
| Leer o marcar notificaciones | **No** (403) | `permissions.py:25-44`; `test_mfa_dataset.py:46` |
| Cargar o descargar documentos de "sus" peticiones | **No** | No tiene celda en `peticiones:documento`; `cargar_documento.py:115-130` solo admite al estudiante propietario o a SECRETARIA_CARRERA |
| Checklist, observar, informe, declaratoria, catálogo | **No** | Sin celdas |
| Interfaz en el portal | Solo `/no-habilitado` | `redirect.ts:13`, `AppLayout.tsx:43` |
| **Ser dependencia emisora de un requisito** | Sí (como dato) | 3 de 5 filas del catálogo; 24 de 40 peticiones |
| **Recibir la notificación "Solicitud de emisión"** | Sí, pero no la puede leer | `solicitar_emision.py:90`; 19 en la BD |
| **Recibir la copia de la declaratoria** | Sí, pero no la puede leer | `declarar_aptitud.py:72`, `:98`; 5 en la BD |

En resumen, el rol funciona hoy como **una etiqueta de unidad emisora y un buzón sin acceso**: recibe avisos que nunca podrá leer.

## 6. Permisos y ámbitos

- **Permitido**: nada, aparte de la autenticación y de endpoints propios de la cuenta que no pasan por `RBACPermission` (MFA y perfil de sesión).
- **Prohibido**: todos los recursos de `RBAC_MATRIX` (mundo cerrado, `permissions.py:135-159`).
- **Ámbito**: `SCOPE_DENEGADO` (`scope_filter.py:49`). Si se combina con otro rol, no amplía el ámbito (`test_ambito_notificaciones.py:199`).
- **Ámbito "asignado"**: no aplica, porque el rol no tiene celda en `peticiones:documento`.

## 7. Usuarios asignados (BD de desarrollo, consulta de solo lectura del 2026-12-06)

| Métrica | Valor |
|---|---|
| Registro `Role` | Existe |
| Filas `UserRole` | 11 |
| Usuarios con el rol | 11, todos activos: `sgtdemo.responsable_practicas` y 10 del dataset `seed_sgt_siaaf` |
| Usuarios que **solo** tienen este rol | 11 (ninguno tiene otro rol) |
| Usuarios sin `facultad_id` | 1 |
| Dispositivos MFA confirmados | 0 |
| `CatalogoDocumental` con `rol_emisor_sugerido` = este rol | 3 de 5, activos: `ART235-02`, `ART235-03` y `ART235-05` |
| `PeticionDocumental` con `dependencia_emisora` = este rol | **24 de 40** (CARGADO 13, VERIFICADO 6, PENDIENTE 4, OBSERVADO 1) |
| `NotificacionInterna` dirigidas a estos usuarios | 24: 19 "Solicitud de emisión" y 5 "Copia: Declaratoria". **0 leídas** |
| Otros registros vinculados a estos usuarios | `MfaChallenge` 15 y `EventoAutenticacion` 23 |

No se muestran contraseñas, secretos ni tokens.

## 8. Dependencias con otros módulos

1. **Peticiones y catálogo**: el dominio de `dependencia_emisora` y de `rol_emisor_sugerido` **es** `ROLE_CHOICES`. Es el acoplamiento principal, y DP-07 ya lo identifica.
2. **Solicitud de emisión**: necesita al menos un usuario con este rol. Sin él, falla para 3 de los 5 requisitos.
3. **Resoluciones y notificaciones**: la copia de la declaratoria se envía a los usuarios con este rol de la facultad.
4. **Ámbito "asignado"** (`peticiones/views.py:110`): compara `dependencia_emisora` con los roles del usuario. Si mañana se diera permiso a este rol, vería las peticiones de **las tres dependencias** a la vez, porque el valor no distingue Tesorería de Idiomas o Prácticas.
5. **Frontend**: etiquetas (`estados.ts`) y el diálogo de solicitud de emisión.
6. **Datos de entorno**: `seed_initial_data`, `seed_sgt_siaaf`/`dataset.py` y las cuentas documentadas para pruebas.

## 9. Pruebas afectadas si se elimina el rol

| Prueba | Qué pasaría |
|---|---|
| `test_rbac_permissions.py:183,235,279,351` | Ya no harían falta las 3 pruebas específicas. Hay que **adaptar** la lista de roles (`:183`) y conservar una prueba de mundo cerrado con un rol desconocido (p. ej. `ROL_DESCONOCIDO`) |
| `test_bandeja_expedientes.py:155`, `test_idor_isolation_expediente.py:186` | Ya no harían falta. Conviene reemplazarlas por una prueba de "usuario sin rol → 403" |
| `test_iniciar_verificacion.py:340`, `test_mi_tramite.py:87`, `test_perfil_academico_endpoint.py:125` | Adaptar: quitar el valor de la parametrización |
| `test_ambito_notificaciones.py:199`, `:226` | Adaptar: usar un rol inexistente o el caso sin rol (ya existe `()`) |
| `test_descargar_documento.py:263`, `:271` | Adaptar al nuevo valor de dependencia emisora |
| `test_mfa_dataset.py:37`, `:46` y las pruebas de `entorno_pruebas` | Adaptar el dataset (cambia de 80 a 70 cuentas o se reasignan las 10) |
| `tests/e2e/test_full_workflow.py:98` | Eliminar la fixture si no se usa |
| `AppLayout.test.tsx:100`, `AsistenteFlotante.test.tsx:204` | Adaptar: usar `ROL_DESCONOCIDO` (el comportamiento probado sigue siendo válido) |
| **Faltan hoy** | No hay ninguna prueba de `solicitar_emision` sobre un requisito cuyo emisor no tenga usuarios. Hay que añadirla antes de cualquier cambio |

Línea base: las 234 pruebas de estos 9 archivos pasan hoy en `develop`.

## 10. Riesgos de eliminación

| # | Riesgo | Severidad |
|---|---|---|
| R1 | Sin usuarios con el rol, `solicitar_emision` lanza `UsuarioEmisorNoEncontradoError` para prácticas, idioma B1 y Tesorería: **3 de los 5 requisitos obligatorios** | **Alta** |
| R2 | Si se quita del enum, las 24 peticiones y las 3 filas del catálogo guardadas en la BD tendrían valores fuera de `choices` (fallos de validación en el admin, `get_dependencia_emisora_display` devolvería el código en bruto) y el contrato OpenAPI cambiaría | **Alta** |
| R3 | El historial de migraciones no puede reescribirse: hace falta una migración nueva de datos y de `choices` | Media |
| R4 | Borrar las 11 cuentas eliminaría en cascada sus `UserRole`, notificaciones (`usuario_destino`), retos MFA y eventos de autenticación, con pérdida de trazabilidad. Hay que **desactivarlas**, no borrarlas | Media |
| R5 | Las especificaciones 001 y 003 y la constitución lo mencionan y son intocables. Cambiar el dominio sin una enmienda deja una contradicción documental | Media |
| R6 | La política de `CLAUDE.md` es "frontend only" (backend, `openapi.yaml` y migraciones intocables). Cualquier alternativa que no sea solo documental requiere **autorización expresa** | Bloqueante de proceso |
| R7 | Las pruebas, el dataset y la documentación de cuentas cambian a la vez (contar 70 u 80 cuentas, los listados por rol) | Baja |

**Riesgos que existen hoy aunque no se elimine nada:**

- **R8**: las notificaciones van a buzones que no se pueden leer (24 sin leer).
- **R9**: `obtener_usuario_emisor` no filtra por ámbito para este rol, así que el aviso con el nombre del estudiante llega a un usuario de cualquier facultad. Es una exposición menor de datos personales.
- **R10**: el diálogo del frontend muestra el código `RESPONSABLE_DEPENDENCIA` en lugar de un nombre legible.

## 11. Comparación de alternativas

| Criterio | **A. Eliminar y repartir entre los 7 roles** | **B. Concepto funcional, no rol** | **C. Conservar como octavo rol** |
|---|---|---|---|
| Ventajas | Coincide con los 7 roles. Elimina un rol inerte | Elimina el rol inerte **sin perder** el dato de la unidad emisora. Resuelve DP-07. Distingue Tesorería, Idiomas y Prácticas. Respeta el mínimo privilegio | Cambio mínimo si se mantiene tal cual. Coincide con la spec 001 (§6.1) |
| Desventajas | **Ningún rol de los 7 representa a Tesorería, Idiomas ni Prácticas**. Habría que asignar esos requisitos a SECRETARIA_CARRERA o DIRECTOR_CARRERA, lo que les **atribuye una emisión que no les corresponde**. Contradice la constitución (§5) | Requiere modelar las "dependencias" (catálogo o enum propio) y migrar datos. Es un trabajo mayor que A | Sigue sin permisos (la spec 001 §6.2 no se los da). Para que sirva, habría que **inventar** celdas RBAC que ninguna fuente aprobada define, y un solo rol mezcla tres unidades distintas |
| Backend | Cambiar `ROLE_CHOICES`, el catálogo, las 24 peticiones, `solicitar_emision`, los destinatarios de la declaratoria y `scope_filter` | Nuevo dominio para `dependencia_emisora`/`rol_emisor_sugerido` desacoplado de `ROLE_CHOICES`; migración de datos; `solicitar_emision` con destinatario definido; quitar el rol del enum en una fase posterior | Ninguno si se deja inerte. Celdas nuevas, filtro por dependencia y destinatario por ámbito si se activa |
| Frontend | Etiquetas y pruebas | Etiquetas por dependencia (`estados.ts`), diálogo de emisión legible, pruebas | Ninguno si sigue inerte. Una vista nueva si se activa (fuera del alcance actual) |
| RBAC | Pierde un rol vacío; riesgo de **conceder de más** a los 7 | Pierde un rol vacío; **sin concesiones nuevas** | Hay que diseñar celdas (FE y BE) sin fuente aprobada |
| Base de datos | Migración de 24+3 registros a roles que no son su emisor real; desactivar 11 cuentas | Migración de 24+3 registros a valores fieles (Tesorería, Idiomas, Prácticas); desactivar 11 cuentas | Ninguno |
| Mantenimiento | Bajo, pero con una deuda semántica (el emisor "falso") | **Bajo y coherente** a largo plazo | Alto: un rol que no hace nada y confunde, o un rol nuevo que mantener |

## 12. Recomendación técnica

### **MANTENER COMO CONCEPTO FUNCIONAL (Alternativa B)**

Fundamentos:

1. **Como rol de autorización no aporta nada**: no tiene celdas, su ámbito está denegado, el portal no lo reconoce y nadie lo usa (0 MFA confirmados).
2. **Como concepto es indispensable**: la constitución (§5) define al "Responsable de dependencia" como actor. Tres de los cinco requisitos legales los emiten unidades que **no son** ninguno de los 7 roles. Repartirlos entre esos roles (A) falsearía quién emite cada certificado. Conservarlo como rol (C) obligaría a inventar permisos que ninguna fuente aprobada define.
3. **Encaja con lo ya decidido**: con DEC-02 (Opción A), la carga la hacen el estudiante o la Secretaría, así que nadie pierde capacidad. Además, la propuesta pendiente de DP-07 ("catálogo de dependencias") es exactamente la Alternativa B.
4. **Mínimo privilegio**: no se transfiere ningún permiso a ADMINISTRADOR ni a otros roles.

**Antes de implementar hay que decidir** (no se resuelve inventando):

- **D1**: valores de dependencia emisora, p. ej. `TESORERIA`, `IDIOMAS` y `PRACTICAS_VINCULACION` (la fixture del frontend ya usa `TESORERIA`), o un catálogo editable. Es la resolución de DP-07.
- **D2**: **quién recibe** la "Solicitud de emisión" de esas dependencias mientras no tengan usuarios: el estudiante propietario, la Secretaría de Carrera del expediente (que ya gestiona el trámite según DEC-02) u otra opción.
- **D3**: si la copia de la declaratoria debe seguir yendo a alguien más, aparte de DECANO y DIRECTOR_CARRERA.
- **D4**: autorización para tocar el backend, las migraciones nuevas y `openapi.yaml`, más una enmienda o nota en la spec 001 (§6.1 frente a §6.2).
- **D5**: qué hacer con las 11 cuentas: desactivarlas (recomendado) o reasignarlas.

## 13. Plan de eliminación (solo si se autoriza la Alternativa B)

Cada fase va en su propia rama de trabajo desde `develop`, siguiendo el Flujo Git y la política de autoría de `CLAUDE.md`. Nada se hace sin autorización.

1. **Fase 0 (pruebas de caracterización)**: añadir pruebas de `solicitar_emision` y de la copia de la declaratoria para los requisitos `ART235-02/03/05`, y de la ausencia de usuarios emisores.
2. **Fase 1 (desacoplar el dominio)**: crear el dominio de dependencias (D1) y cambiar `choices` de `rol_emisor_sugerido` y `dependencia_emisora` mediante una **migración nueva** con migración de datos: 3 filas del catálogo y 24 peticiones, con una función inversa para revertir. Mantener que `scope_asignado_field` siga funcionando para SECRETARIA_CARRERA y DIRECTOR_CARRERA.
3. **Fase 2 (destinatarios)**: `solicitar_emision.obtener_usuario_emisor` resuelve las dependencias sin usuarios según D2, con ámbito por carrera o facultad (corrige R9). En `declarar_aptitud.py:72` y `notification_service.py:308`, quitar el rol de la lista (D3).
4. **Fase 3 (retirar el rol)**: desactivar las 11 cuentas (no borrarlas) y quitar sus `UserRole` según D5. Después, quitar `ROLE_RESPONSABLE_DEPENDENCIA` de `ROLE_CHOICES` (migración nueva de `Role.name`), de `scope_filter.py:49`, de `views.py:364` y de los seeds y el dataset.
5. **Fase 4 (contrato y frontend)**: regenerar `openapi.yaml`; etiquetas por dependencia en `estados.ts`; nombre legible en `SolicitarEmisionDialog.tsx`; quitar el comentario de `roles.ts`; adaptar las pruebas.
6. **Fase 5 (documentación)**: actualizar el README, `CLAUDE.md` (estado), `docs/auditoria-backend/MATRIZ_PERMISOS_ROLES.md`, DP-07 (resuelta), GAP-RBAC-01 y C-15 en la bóveda. Hacer una nota o enmienda de la spec 001, pero solo con autorización, porque es intocable.
7. **Verificación**: suite del backend con SQLite y PostgreSQL; `npm run lint`, `typecheck`, `test` y `build`; reconstruir nginx; prueba manual de la solicitud de emisión de los tres requisitos.

## 14. Inventario de archivos que deberán modificarse (Alternativa B)

**Backend: código**
- `backend/src/apps/authentication/adapters/models.py` (`:14`, `:24`)
- `backend/src/apps/peticiones/adapters/models.py` (`:50`, `:84`)
- `backend/src/apps/peticiones/services/solicitar_emision.py` (`:90`, `:105-133`)
- `backend/src/apps/resoluciones/services/declarar_aptitud.py` (`:72`)
- `backend/src/apps/notificaciones/services/notification_service.py` (`:308`)
- `backend/src/core/adapters/scope_filter.py` (`:49`)
- `backend/src/apps/expedientes/adapters/views.py` (`:354`, `:364`)
- `backend/src/apps/peticiones/adapters/serializers.py` (`dependencia_emisora_display`, `:36`)
- `backend/src/apps/authentication/adapters/management/commands/seed_initial_data.py` (`:60`)
- `backend/src/apps/entorno_pruebas/dataset.py` (`:29`, `:42`, `:113`) y `.../seed_sgt_siaaf.py` (`:334`)

**Backend: migraciones nuevas** (las existentes no se editan)
- `peticiones`: `choices` y migración de datos (catálogo y peticiones)
- `authentication`: `choices` de `Role.name`

**Contrato**
- `backend/openapi.yaml` (`:1523`, `:1533`; regenerado)

**Pruebas del backend**
- `apps/authentication/tests/test_rbac_permissions.py`
- `apps/expedientes/tests/{test_bandeja_expedientes, test_idor_isolation_expediente, test_iniciar_verificacion, test_mi_tramite}.py`
- `apps/academico/tests/test_perfil_academico_endpoint.py`
- `apps/notificaciones/tests/test_ambito_notificaciones.py`
- `apps/peticiones/tests/test_descargar_documento.py`
- `apps/entorno_pruebas/tests/test_mfa_dataset.py` y las demás pruebas del dataset
- `backend/tests/e2e/test_full_workflow.py`
- Nuevas: pruebas de solicitud de emisión por dependencia

**Frontend**
- `frontend/src/lib/estados.ts` (`:56`)
- `frontend/src/auth/roles.ts` (`:12`, comentario)
- `frontend/src/features/peticiones/SolicitarEmisionDialog.tsx` (`:22`)
- `frontend/src/mocks/fixtures.ts` (`:130`, alinear con los valores reales)
- `frontend/src/components/layout/AppLayout.test.tsx` (`:100-101`)
- `frontend/src/features/asistente/AsistenteFlotante.test.tsx` (`:204`)

**Documentación**
- `README.md` (`:416`, `:564`) y `CLAUDE.md` (`:146`)
- `docs/auditoria-backend/MATRIZ_PERMISOS_ROLES.md`
- `docs/planificacion-backend/REGISTRO_DECISIONES_TECNICAS.md` (DP-07)
- `docs/06-seguridad/autorizacion.md` y `docs/03-modulos/modulo-core.md`
- `SIAAF-KNOWLEDGE/02-BACKEND/PERMISSIONS_ROLES.md`, `12-DEGREE-PROCESSES/REQUESTS_AND_APPLICATIONS.md`, `05-EXECUTION/BLOCKED_TASKS.md`, `00-CORE/DECISIONS_LOG.md` y `13-TRACEABILITY/DOCUMENT_TRACEABILITY.md`
- Especificaciones 001 y 003: solo con autorización expresa (enmienda o nota de trazabilidad)

---

### Anexo: evidencia de ejecución

```
# Pruebas (copia de origin/develop eb9ddd7, contenedor sin red, SQLite):
pytest test_rbac_permissions.py test_bandeja_expedientes.py test_idor_isolation_expediente.py \
       test_iniciar_verificacion.py test_mi_tramite.py test_perfil_academico_endpoint.py \
       test_ambito_notificaciones.py test_descargar_documento.py test_mfa_dataset.py
→ 234 passed, 25 warnings in 19.50s

# Origen:
git log --all --reverse -S"RESPONSABLE_DEPENDENCIA"   → primer commit de código 795d6a7 (Dan1el17)
git show 6311999:sgt-siaaf/specs/001-tramite-titulacion/specify.md   → §6.1 con 8 roles; §6.2 con 7 columnas
```
