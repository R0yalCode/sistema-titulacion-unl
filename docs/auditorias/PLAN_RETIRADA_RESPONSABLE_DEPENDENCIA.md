# Plan técnico de retirada de `RESPONSABLE_DEPENDENCIA` del MVP (aplicación estricta de DEC-02, Opción A)

| Campo | Valor |
|---|---|
| Fecha | 2026-12-07 |
| Decisión de alcance | El responsable del proyecto (R0yalCode) decidió el 2026-12-07 **retirar `RESPONSABLE_DEPENDENCIA` del MVP** y corregir la implementación para que respete **DEC-02, Opción A**. El rol no se mantiene ni se transforma en un catálogo de dependencias |
| Antecedente | `docs/auditorias/AUDITORIA_ROL_RESPONSABLE_DEPENDENCIA.md` (2026-12-06) |
| Tipo | **Solo análisis y plan.** No se modificó código, base de datos, cuentas, permisos, migraciones, OpenAPI, ramas ni commits, ni se reconstruyó ningún servicio |
| Código de referencia | `origin/develop` @ `eb9ddd7`. Las rutas y líneas se refieren a esa revisión |
| BD de referencia | `sgt-siaaf-backend-1` (desarrollo, `:8000`). Solo se hicieron consultas de lectura |
| Estado | **Pendiente de autorización expresa.** Ver §10 (gobernanza) y §13 (decisiones) |

---

## 1. Resumen

1. **El problema real no es solo un rol sin permisos: la implementación contradice DEC-02.**
   - Los requisitos de prácticas, idioma B1 y Tesorería tienen como dependencia emisora a `RESPONSABLE_DEPENDENCIA`. Eso tiene dos efectos:
     - **La Secretaría de Carrera no puede cargar esos certificados**, aunque DEC-02 la autoriza expresamente. El servicio `cargar_documento` solo la admite si `dependencia_emisora == "SECRETARIA_CARRERA"`.
     - **La solicitud de emisión necesita encontrar un usuario con ese rol.** Hoy las 19 solicitudes de la BD llegaron todas a una sola cuenta (`cuenta-dataset-02`), de otra carrera o facultad, que no puede leerlas.
   - Esa es la huella de la **Opción B** en el código.
2. **Corrección propuesta:** reasignar la dependencia emisora de esos 3 requisitos, y de sus 24 peticiones, a `SECRETARIA_CARRERA`. Es el único valor que encaja a la vez con las tres fuentes:
   - **DEC-02:** la Secretaría carga los certificados.
   - **RF-004 / HU-002:** la solicitud genera una notificación "al rol emisor".
   - **CA-002 / FL-02:** el ejemplo de bandeja de destino es `SECRETARIA_CARRERA`.

   Con esto no se crea ningún destinatario ni responsabilidad nueva: es la responsabilidad que DEC-02 ya asigna. Aun así, queda como decisión **D1** para que la confirmes.
3. **Retirada del rol en todas las capas:** enum, ámbitos, bandeja, destinatarios de la declaratoria, seeds, dataset, OpenAPI, frontend, pruebas y documentación. Se hace con **dos migraciones nuevas**; las históricas no se tocan.
4. **Las 11 cuentas** solo tienen este rol y **ningún registro protegido** (`PROTECT`) depende de ellas. Se pueden eliminar sin romper la integridad. Primero se genera un manifiesto de trazabilidad, después una baja lógica reversible y, por último, la eliminación física con autorización.
5. **Riesgo operativo crítico:** aplicar los cambios en `:8000` exige reconstruir el backend. Hoy hay **37 PDF solo en la capa del contenedor**, y 21 son documentos de estas 24 peticiones. Antes de reconstruir hace falta un respaldo verificado por hash.
6. **Se necesitan excepciones de gobernanza** a `CLAUDE.md`: backend, migraciones, OpenAPI, especificación 001 y constitución (§10).

---

## 2. La implementación frente a DEC-02

### 2.1 Qué aprobó DEC-02

`sgt-siaaf/specs/001-tramite-titulacion/clarify.md:86-89` (DEC-02) y `:164-177` (ficha AP-03):

> "Para el MVP de la Fase 1, los certificados de prácticas, idioma B1, Tesorería y aprobación del director de trabajo pueden ser solicitados mediante petición interna y cargados por el **Estudiante** o la **Secretaria de Carrera**, manteniendo la trazabilidad del usuario que sube el PDF."
>
> "Se adopta definitivamente la **Opción A** para el MVP […] La arquitectura mantendrá los componentes desacoplados para habilitar roles emisores específicos (**Opción B**) en incrementos futuros."

Fuente docente F-06: "Los departamentos que emiten certificados posiblemente no participen en el prototipo".

Las demás fuentes del flujo:

- **RF-004** (`specify.md:395-402`): la solicitud se enruta "a la bandeja del rol emisor" y genera una `NotificacionInterna` "al rol emisor".
- **FL-02** (`specify.md:217-222`): la notificación va "a la bandeja de la dependencia emisora (ej. `SECRETARIA_CARRERA`)". El funcionario emisor la atiende subiendo el PDF.
- **CA-002** (`specify.md:652-655`): la notificación va "en la bandeja del rol `SECRETARIA_CARRERA`".

### 2.2 Dónde se implementó la Opción B

| # | Ubicación | Qué hace | Por qué es Opción B |
|---|---|---|---|
| B1 | `backend/src/apps/peticiones/adapters/migrations/0002_catalogo_base_art235.py:19-42` (commit `f45717e`, Dan1el17) | Siembra `ART235-02`, `-03` y `-05` con `rol_emisor_sugerido = "RESPONSABLE_DEPENDENCIA"` | Asigna la emisión a un rol emisor específico de las unidades |
| B2 | `backend/src/apps/expedientes/services/crear_expediente.py:206`; `backend/src/apps/verificacion/services/evaluar_checklist.py:229` | Copian `rol_emisor_sugerido` a `dependencia_emisora` en cada petición nueva o regenerada | Propagan B1 a todos los expedientes |
| B3 | `backend/src/apps/peticiones/services/solicitar_emision.py:89-100`, `:105-133` | `obtener_usuario_emisor(peticion.dependencia_emisora, …)` busca un **usuario con ese rol**. Para este rol no filtra por carrera ni facultad (`:118-121`), y si no hay ninguno lanza `UsuarioEmisorNoEncontradoError`, que la vista convierte en `emisor_no_configurado` (`peticiones/adapters/views.py:230-241`) y deshace todo (`transaction.atomic`) | Para solicitar el certificado hace falta una cuenta de la unidad emisora |
| B4 | `backend/src/apps/peticiones/services/cargar_documento.py:122-130` | La Secretaría solo carga si `dependencia_emisora == "SECRETARIA_CARRERA"` (VULN-002) | La regla es correcta. Combinada con B1, **le impide a la Secretaría cargar 3 de los 4 certificados que DEC-02 le asigna** |
| B5 | `backend/src/apps/resoluciones/services/declarar_aptitud.py:72` y `backend/src/apps/notificaciones/services/notification_service.py:308` | Envían copia de la declaratoria a los usuarios con este rol | Trata a las unidades como actores del flujo. Además, el docstring de `declarar_aptitud.py:67` dice "DECANO y DIRECTOR_CARRERA": el código y su documentación no coinciden |
| B6 | `backend/src/apps/authentication/adapters/models.py:14`, `:24`; `seed_initial_data.py:56-60`; `entorno_pruebas/dataset.py:29`, `:42`, `:113` | Rol, cuenta demo y 10 cuentas del dataset | Materializan el rol emisor |

### 2.3 Comportamiento actual frente al aprobado

| Paso (FL-02 + DEC-02) | Aprobado (Opción A) | Actual para ART235-02, -03 y -05 |
|---|---|---|
| El estudiante solicita la emisión | `PENDIENTE → SOLICITADO` + notificación al rol emisor (Secretaría de la carrera) | `SOLICITADO` + notificación a **la primera cuenta `RESPONSABLE_DEPENDENCIA` del sistema**, de cualquier facultad (`cuenta-dataset-02` recibió las 19). Esa cuenta no puede leerla (403). Si no existiera ninguna cuenta así, la solicitud **fallaría** |
| El estudiante carga el PDF | Permitido | Permitido |
| La Secretaría de Carrera carga el PDF | **Permitido** | **Denegado** (`cargar_documento.py:125`). En el frontend, el botón tampoco aparece (`accionesPeticion.ts:40-53`) |
| La Secretaría descarga y consulta | Ámbito asignado | Sin acceso (la petición no está "asignada" a la Secretaría) |
| Copia de la declaratoria | DECANO y DIRECTOR_CARRERA (`declarar_aptitud.py:67`) | Además, a los `RESPONSABLE_DEPENDENCIA` de la facultad (5 copias que nadie puede leer) |

### 2.4 Cómo debe funcionar con la Opción A

- **Datos:** `rol_emisor_sugerido` (catálogo) y `dependencia_emisora` (peticiones) = `SECRETARIA_CARRERA` para `ART235-02`, `-03` y `-05`. `ART235-01` (récord) sigue en `SECRETARIA_CARRERA` y `ART235-04` sigue en `DIRECTOR_CARRERA`, sin cambios.
- **Solicitud** (sin cambio de reglas): el estudiante propietario solicita (celda RBAC `peticiones` POST `ESTUDIANTE: SCOPE_OWN`, `permissions.py:69`). `obtener_usuario_emisor("SECRETARIA_CARRERA", expediente)` notifica a la Secretaría **de la carrera del expediente**. Se verificó que las 4 carreras con expedientes tienen Secretaría activa.
- **Carga:**
  - El estudiante propietario puede cargar (sin cambios).
  - La Secretaría de la misma carrera puede cargar, porque ahora se cumple `dependencia_emisora == "SECRETARIA_CARRERA"`.
  - La regla VULN-002 **no se toca**.
  - El frontend no necesita cambiar su lógica: `puedeCargarDocumento` ya usa la regla correcta.
- **Endurecimiento recomendado (D3):** quitar el *fallback* global de `solicitar_emision.py:123-127` ("si no hay usuario en el ámbito, el primero del sistema"). Con la Opción A llevaría una solicitud, con el nombre del estudiante, a la Secretaría de **otra carrera**. Sin ese *fallback*, si falta la Secretaría de la carrera, la operación responde `emisor_no_configurado` (un contrato que ya existe), en lugar de filtrar datos a otra carrera.

> **Hallazgo relacionado, fuera de alcance (no se toca):** DEC-02 también incluye "aprobación del director de trabajo" (`ART235-04`, emisor `DIRECTOR_CARRERA`). La Secretaría tampoco puede cargarlo hoy (misma regla B4). Es otra desviación de DEC-02, pero **no tiene nada que ver con este rol**, y corregirla cambiaría responsabilidades de un rol de los 7. Queda como decisión **D6**.

---

## 3. Inventario de retirada por capa

Acción: **Q** = quitar · **M** = modificar · **N** = nuevo · **R** = regenerar · **=** = sin cambios (solo se verifica)

### 3.1 Backend: modelos, autorización y reglas de negocio

| Archivo:línea | Acción | Detalle |
|---|---|---|
| `backend/src/apps/authentication/adapters/models.py:14`, `:24` | Q | Constante `ROLE_RESPONSABLE_DEPENDENCIA` y su entrada en `ROLE_CHOICES`. Esto limita también los valores válidos de `rol_emisor_sugerido` y `dependencia_emisora`, que importan `ROLE_CHOICES` (`peticiones/adapters/models.py:13`, `:50`, `:84`) |
| `backend/src/apps/authentication/adapters/permissions.py:24-130` | = | `RBAC_MATRIX` no contiene el rol. Se verifica con una prueba de que ningún recurso lo nombra |
| `backend/src/core/adapters/scope_filter.py:49` | Q | `"RESPONSABLE_DEPENDENCIA": SCOPE_DENEGADO`. Un rol desconocido ya no aporta ámbito (mundo cerrado, docstring `:55-60`) |
| `backend/src/apps/expedientes/adapters/views.py:354`, `:364` | Q | Comentario y entrada del `MAPA_INTERVENCION_POR_ROL`. El uso en `:397` ya es `.get(rol, ())` |
| `backend/src/apps/resoluciones/services/declarar_aptitud.py:72` | M | `name__in=["DECANO", "DIRECTOR_CARRERA"]`, alineado con su docstring `:67` |
| `backend/src/apps/notificaciones/services/notification_service.py:308` | M | Ídem |
| `backend/src/apps/peticiones/services/solicitar_emision.py:1-5`, `:105-133` | M | Docstring (Opción A). Quitar el *fallback* global `:123-127` (D3). Con los datos migrados, la dependencia solo puede ser `SECRETARIA_CARRERA` o `DIRECTOR_CARRERA` |
| `backend/src/apps/peticiones/adapters/views.py:124-131` | M | Texto OpenAPI de `emisor_no_configurado`: "no hay Secretaría/Dirección de la carrera del expediente" |
| `backend/src/apps/peticiones/services/cargar_documento.py:122-130` | = | No cambia. Se verifica que la Secretaría ya puede cargar los 3 requisitos |
| `backend/src/apps/verificacion/adapters/models.py:12` | = | Importa `ROLE_CHOICES` sin usarlo para este rol |

### 3.2 Backend: datos de entorno

| Archivo:línea | Acción | Detalle |
|---|---|---|
| `backend/src/apps/authentication/adapters/management/commands/seed_initial_data.py:56-60` | Q | Cuenta demo `responsable_practicas`. Quedan 7 cuentas |
| `backend/src/apps/entorno_pruebas/dataset.py:29`, `:42`, `:113` | Q | Rol en `ROLES`, etiqueta y ámbito. Quedan 70 cuentas |
| `backend/src/apps/entorno_pruebas/adapters/management/commands/seed_sgt_siaaf.py:330-337` | = | La regla "la Secretaría carga lo suyo" pasa a cubrir 4 requisitos. Se revisan los conteos del resumen y de las pruebas de escenarios |
| `backend/src/apps/authentication/adapters/management/commands/` | **N** | Comando `retirar_cuentas_responsable_dependencia` (§5): simulación por defecto, `--ejecutar --confirmar`, manifiesto |

### 3.3 Migraciones previstas (las históricas `0001`/`0002` son inmutables)

| Migración nueva | Contenido | Reversible |
|---|---|---|
| `backend/src/apps/peticiones/adapters/migrations/0004_opcion_a_dependencia_emisora.py` | (1) `RunPython`: en `CatalogoDocumental`, `rol_emisor_sugerido` de `RESPONSABLE_DEPENDENCIA` a `SECRETARIA_CARRERA` (solo filas con ese valor; hoy `ART235-02`, `-03` y `-05`); en `PeticionDocumental`, `dependencia_emisora` de `RESPONSABLE_DEPENDENCIA` a `SECRETARIA_CARRERA` (hoy 24 filas). Solo cambia ese campo: no toca estados, fechas ni documentos. (2) `AlterField` de `choices` en ambos campos | Sí. La inversa restaura por `codigo_requisito` (`ART235-02/03/05`) en el catálogo y por requisito en las peticiones |
| `backend/src/apps/authentication/adapters/migrations/0004_retirar_rol_responsable_dependencia.py` | (1) `AlterField` de `Role.name` (`choices`). (2) `RunPython` con **guarda**: si queda algún `UserRole` con este rol, **aborta** con un mensaje que remite al comando de §5; si no, borra la fila `Role`. Depende de `peticiones/0004` | Sí. La inversa recrea la fila `Role` sin usuarios |

- `choices` no genera DDL en PostgreSQL. Se verifica con `sqlmigrate`, que solo debe mostrar las operaciones de datos.
- En una BD nueva (CI o pruebas), `0002` siembra el valor antiguo y `0004` lo convierte, así que el resultado es coherente.
- **Orden obligatorio en un entorno con cuentas:** comando de cuentas (§5) → `migrate`. La guarda impide hacerlo al revés.

### 3.4 OpenAPI

| Archivo:línea | Acción |
|---|---|
| `backend/openapi.yaml:1523`, `:1533` | R: regenerar con el generador del proyecto. Desaparece el valor del enum `DependenciaEmisoraEnum` / `RolEmisorSugeridoEnum`. Es un **cambio de contrato** (se elimina un valor del enum) |

### 3.5 Frontend (no hay navegación ni rutas exclusivas que retirar)

| Archivo:línea | Acción | Detalle |
|---|---|---|
| `frontend/src/lib/estados.ts:56` | Q | Etiqueta "Responsable de dependencia" |
| `frontend/src/auth/roles.ts:10-13` | M | Comentario: el rol ya no existe |
| `frontend/src/features/peticiones/SolicitarEmisionDialog.tsx:22` | M | Mostrar `nombreRol(...)` en vez del código en bruto |
| `frontend/src/mocks/fixtures.ts:130` | M | `'TESORERIA'` (valor inexistente en el backend) → `'SECRETARIA_CARRERA'` (CA-G-01: sin datos que no existan) |
| `frontend/src/features/peticiones/accionesPeticion.ts:40-53`; `frontend/src/auth/redirect.ts:11-13`; `frontend/src/auth/guards.tsx:29`; `frontend/src/components/layout/AppLayout.tsx:43` | = | No dependen del rol. Un rol desconocido sigue yendo a `/no-habilitado` |
| `frontend/src/components/layout/AppLayout.test.tsx:100-101`; `frontend/src/features/asistente/AsistenteFlotante.test.tsx:204` | M | Usar `'ROL_DESCONOCIDO'`. El comportamiento probado se mantiene |
| Etiqueta "Dependencia emisora" (`PeticionesTabla.tsx:45`, `PeticionesSection.tsx:24`, `SeguimientoPeticionPage.tsx:111`) | D4 | Para el certificado de Tesorería mostrará "Secretaría de carrera". Con la Opción A el campo significa "quién la tramita en el sistema". Se puede renombrar la etiqueta (D4) |

### 3.6 Pruebas existentes que hay que adaptar

| Archivo:línea | Acción |
|---|---|
| `backend/src/apps/authentication/tests/test_rbac_permissions.py:183`, `:235`, `:279`, `:351` | Quitar el rol de la lista; convertir las 3 pruebas de mundo cerrado para que usen un rol desconocido |
| `backend/src/apps/expedientes/tests/test_bandeja_expedientes.py:155-158`; `test_idor_isolation_expediente.py:186-189` | Sustituir por "usuario sin rol → 403" |
| `backend/src/apps/expedientes/tests/test_iniciar_verificacion.py:340`; `test_mi_tramite.py:87`; `backend/src/apps/academico/tests/test_perfil_academico_endpoint.py:125` | Quitar el valor de la parametrización |
| `backend/src/apps/notificaciones/tests/test_ambito_notificaciones.py:199`, `:226` | Usar un rol desconocido |
| `backend/src/apps/peticiones/tests/test_descargar_documento.py:263`, `:271` | Cambiar el valor de prueba |
| `backend/src/apps/authentication/tests/test_seed_initial_data.py:50` | `8 → 7` |
| `backend/tests/integration/test_proteccion_seeders_postgres.py:80` | `8 → 7` |
| `backend/src/apps/entorno_pruebas/tests/test_mfa_dataset.py:37`, `:46`, `:96-97`; `test_proteccion_dataset.py:62`, `:79`; `test_seed_sgt_siaaf.py:35`, `:43-44`, `:140` | Quitar el rol; `80 → 70` |
| `backend/tests/e2e/test_full_workflow.py:97-100` | Quitar la fixture `rol_responsable_dependencia` si no se usa |

---

## 4. Base de datos: estado actual (lectura del 2026-12-07)

| Elemento | Valor |
|---|---|
| Fila `Role` | 1 |
| `UserRole` | 11 (11 cuentas, ninguna con otro rol) |
| `CatalogoDocumental` afectado | `ART235-02-PRACTICAS-VINCULACION`, `ART235-03-IDIOMA-B1` y `ART235-05-TESORERIA` (activos) |
| `PeticionDocumental` afectadas | 24 (8 por requisito), en 8 expedientes. Estado de la petición: CARGADO 13, VERIFICADO 6, PENDIENTE 4, OBSERVADO 1, **SOLICITADO 0**. Estado del expediente: BORRADOR 6, EN_VERIFICACION 6, ENVIADA 3, OBSERVADA 3, INFORME_EMITIDO 3, DECLARADA_APTA 3 (conteo por petición) |
| `DocumentoEntregado` de esas peticiones | 21, **todos subidos por estudiantes**; ninguno por las 11 cuentas |
| Notificaciones a las 11 cuentas | 24: 19 "Solicitud de emisión" (todas a `cuenta-dataset-02`) y 5 "Copia: Declaratoria". 0 leídas |

---

## 5. Las 11 cuentas

### 5.1 Identificación (sin contraseñas, cédulas ni IP)

| Cuenta | Origen | Notif. | Ev. autenticación | Retos MFA | Registro dataset |
|---|---|---|---|---|---|
| `cuenta-dataset-01` | dataset | 0 | 0 | 1 | 1 |
| `cuenta-dataset-02` | dataset | 19 | 0 | 1 | 1 |
| `cuenta-dataset-03` | dataset | 1 | 0 | 1 | 1 |
| `cuenta-dataset-04` | dataset | 1 | 0 | 1 | 1 |
| `cuenta-dataset-05` | dataset | 1 | 0 | 2 | 1 |
| `cuenta-dataset-06` | dataset | 0 | 0 | 1 | 1 |
| `cuenta-dataset-07` | dataset | 0 | 0 | 1 | 1 |
| `cuenta-dataset-08` | dataset | 0 | 0 | 1 | 1 |
| `cuenta-dataset-09` | dataset | 1 | 0 | 1 | 1 |
| `cuenta-dataset-10` | dataset | 1 | 0 | 1 | 1 |
| `sgtdemo.responsable_practicas@unl.edu.ec` | `seed_initial_data` | 0 | 23 (4 `LOGIN_EXITOSO`, último el 2026-11-18) | 4 | 0 |

Las 11 están activas, no son `staff` ni `superuser` y no tienen MFA confirmado ni dispositivos de confianza.

### 5.2 Qué depende de ellas y qué pasa al eliminarlas

| Relación (FK a `User`) | `on_delete` | Filas | Efecto de borrar la cuenta |
|---|---|---|---|
| `authentication.UserRole.user` | CASCADE | 11 | Se borran |
| `authentication.MfaChallenge.user` | CASCADE | 15 | Se borran (retos ya caducados) |
| `notificaciones.NotificacionInterna.usuario_destino` | CASCADE | **24** | **Se borran** |
| `authentication.EventoAutenticacion.user` | SET_NULL | 23 | Se conservan, pero **pierden el vínculo** con la cuenta |
| `entorno_pruebas.RegistroDatasetSintetico` (`objeto_id` en texto, sin FK) | — | 10 | Quedan huérfanos si no se limpian |
| `DocumentoEntregado.subido_por`, `EventoAuditoria.usuario`, `HistorialEstado`, `ObservacionAccionable`, `ChecklistVerification`, `InformeAptitud`, `DeclaratoriaAptitud`, `ExpedienteTitulacion.estudiante`, `EventoCatalogoAcademico` | PROTECT | **0** | No hay nada que bloquee el borrado |

**Ningún expediente, documento, observación, informe, declaratoria ni evento de auditoría depende de estas cuentas.** Lo único que se pierde son 24 notificaciones que nadie leyó y su vínculo con 23 eventos de autenticación.

### 5.3 Cómo conservar la trazabilidad (propuesta en tres pasos)

1. **C1, manifiesto (solo lectura).** El comando nuevo, en modo simulación, genera un JSON **fuera del repositorio**, porque el repositorio es público: `~/Respaldos/sgt-siaaf/retiro-responsable-dependencia-<fecha>/manifiesto.json`. Contiene:
   - **Cuentas:** id, usuario, correo, origen y fechas. Sin contraseña, cédula, secretos TOTP ni `token_hash`.
   - **Relaciones:** los ids de `UserRole` y `MfaChallenge`; de cada `EventoAutenticacion`, el id, tipo y fecha, sin IP ni *user agent*; de cada notificación, el id, título, número de expediente, id de petición, fecha y si se leyó.
   - **Datos que cambian:** las filas de `RegistroDatasetSintetico` y las 24 peticiones con su valor anterior y el nuevo de `dependencia_emisora`.

   Su SHA-256 se anota en la bitácora de sesión de `SIAAF-KNOWLEDGE/09-SESSION-LOGS/`.
2. **C2, baja lógica (reversible).** En una transacción, solo sobre cuentas cuyo **único** rol sea este:
   - `is_active = False` y contraseña inutilizable (`set_unusable_password`).
   - Borrar sus `UserRole`.

   No se reasignan a otro rol. Con eso, el inicio de sesión y cualquier JWT emitido antes dejan de funcionar: SimpleJWT rechaza usuarios inactivos, y se comprobará con una prueba.
3. **C3, eliminación física (irreversible, requiere un "sí" aparte).** Tras C1 y C2:
   - Borrar las 11 cuentas y sus 10 filas de `RegistroDatasetSintetico`.
   - Por CASCADE desaparecen las 24 notificaciones y los 15 retos. Los 23 eventos de autenticación quedan con `user = NULL`, y el manifiesto conserva la correspondencia por id de evento.
   - Se hace en una sola transacción: si apareciera alguna fila `PROTECT`, todo se revierte.

> **Alternativa de trazabilidad dentro de la BD (D5):** `EventoAuditoria.accion` y `EventoAutenticacion.tipo` tienen `choices` cerrados. Registrar un evento "CUENTA_RETIRADA" exigiría ampliar esos enums (código y migración). Además, `EventoAuditoria.usuario` es `PROTECT`, así que un evento que apunte a la cuenta **impediría borrarla**. Por eso se propone el manifiesto externo, la bitácora y el commit como registro, salvo que decidas ampliar los enums.

**Las cuentas preservadas no se tocan:** el comando filtra por "único rol = `RESPONSABLE_DEPENDENCIA`" y excluye cuentas con MFA confirmado (memoria `no-resetear-datos-del-usuario`). Hoy no hay ninguna en ese caso.

---

## 6. Las 24 peticiones y los tres requisitos

- **No se borra nada.** Solo cambia `dependencia_emisora` (y `rol_emisor_sugerido` en el catálogo) a `SECRETARIA_CARRERA`. Estados, fechas, `subido_por`, versiones, hashes y archivos no cambian.
- **Por estado:**
  - **PENDIENTE (4):** al solicitarse, la notificación irá a la Secretaría de su carrera.
  - **OBSERVADO (1):** pueden volver a cargarla el estudiante o, desde ahora, la Secretaría.
  - **CARGADO / VERIFICADO (19):** no cambian.
  - **SOLICITADO:** no hay ninguna, así que **no queda ninguna solicitud huérfana**.
- **No se crean notificaciones retroactivas** para la Secretaría, para no inventar destinatarios ni hechos. Las 19 solicitudes históricas quedan en el manifiesto.
- Las peticiones que se regeneren en una subsanación (`evaluar_checklist.py:229`) heredarán el nuevo valor del catálogo.

---

## 7. Documentación

**Principio:** no se reescribe la historia. DEC-02 (Opción A y la Opción B como posibilidad futura) se mantiene íntegra. Se añade una decisión nueva que la aplica y retira el rol.

| Documento | Cambio propuesto | Gobernanza |
|---|---|---|
| `SIAAF-KNOWLEDGE/00-CORE/DECISIONS_LOG.md` | Nueva **DK-015 (2026-12-07)**: retirada de `RESPONSABLE_DEPENDENCIA` del MVP en aplicación de DEC-02 (Opción A); la Opción B sigue siendo una posibilidad futura no aprobada. Cierra DK-007 (parte del rol) | Libre |
| `docs/planificacion-backend/REGISTRO_DECISIONES_TECNICAS.md:86` (DP-07) | Marcar **"Cerrada: no aplica al MVP (DK-015)"**, conservando el texto original | Libre |
| `SIAAF-KNOWLEDGE/05-EXECUTION/BLOCKED_TASKS.md:42` (GAP-RBAC-01); `13-TRACEABILITY/DOCUMENT_TRACEABILITY.md:30` (C-15) | Resolver con referencia a DK-015 | Libre |
| `SIAAF-KNOWLEDGE/02-BACKEND/PERMISSIONS_ROLES.md:25`, `:57`; `12-DEGREE-PROCESSES/REQUESTS_AND_APPLICATIONS.md:19-32`; `00-CORE/{SYSTEM, CURRENT_STATE, PROJECT_OVERVIEW}.md`; `08-OPERATIONS/INITIAL_DATA.md:130`; `01-ARCHITECTURE/API_CONTRACTS.md` | 7 roles; emisor de los 3 requisitos = Secretaría (Opción A); retirada fechada | Libre |
| `README.md:227`, `:448`; `CLAUDE.md:146` | Quitar la cuenta y el rol "sin permisos"; nota de retirada | Libre (`CLAUDE.md` es del responsable) |
| `docs/06-seguridad/autorizacion.md:32`; `docs/autenticacion/flujo-autenticacion.md:91`; `docs/02-arquitectura/c4/contexto.md:37`; `docs/03-modulos/modulo-core.md:16`; `docs/auditoria-backend/MATRIZ_PERMISOS_ROLES.md` | Actualizar a 7 roles con una nota de retirada | Libre |
| Informes históricos (`docs/auditoria-backend/*`, `docs/sprint-S1/*`, `docs/auditoria/*`, `docs/indicadores/*`, `docs/planificacion-backend/{AUDITORIA_INTEGRAL, PLAN_*}.md`, `SIAAF-KNOWLEDGE/90-ORIGINAL-SOURCES/*`) | **No se modifican**: son registros fechados. Basta la trazabilidad en DK-015 | — |
| `sgt-siaaf/specs/001-tramite-titulacion/specify.md:150` (§6.1 "8 roles"), `plan.md:38`, `:53`, `tasks.md:227`, `:284` | Solo una **nota de enmienda** junto al texto ("Retirado del MVP por DK-015, 2026-12-07; Opción B de DEC-02 como posibilidad futura"), sin borrar el texto original | **Intocable según `CLAUDE.md`: requiere autorización expresa** |
| `sgt-siaaf/.specify/memory/constitution.md:322-334`; `specs/001/constitucion.md:351-363` | Se recomienda **no modificarla**. La §5 dice que los roles exactos "deberán validarse" y que los actores "se pueden representar", así que no obliga a tener este rol. La interpretación se registra en `DOCUMENT_TRACEABILITY.md` | Modificarla requiere autorización |
| `sgt-siaaf/specs/003-frontend-titulacion/clarify.md:73`, `:152`, `:239`; `specify.md:46`, `:81`, `:139`, `:141` | CL-07 e INC-03: "Resuelto: retirado (DK-015)". Quitar el rol de la lista de §5.4 con una nota | Es la spec activa del frontend: se recomienda confirmarlo |

---

## 8. Verificaciones

### 8.1 Pruebas nuevas

| # | Prueba (archivo propuesto) | Demuestra |
|---|---|---|
| V1 | `peticiones/tests/test_opcion_a_emision.py::test_estudiante_solicita_cada_requisito` (parametrizada con los 5 códigos) | El estudiante solicita la emisión de los 5 requisitos: 200, `SOLICITADO` y notificación a la Secretaría o Dirección **de la carrera del expediente** |
| V2 | `::test_solicitud_no_requiere_usuario_responsable_dependencia` | Sin ninguna cuenta ni fila `Role` del rol retirado, las 5 solicitudes funcionan |
| V3 | `::test_sin_secretaria_en_la_carrera_no_notifica_a_otra_carrera` (si se aprueba D3) | Responde `emisor_no_configurado` y **no** notifica a otra carrera |
| V4 | `test_opcion_a_emision.py::test_secretaria_carga_practicas_idioma_tesoreria` | La Secretaría de la misma carrera carga `ART235-01/02/03/05`: 201 y `subido_por` = Secretaría |
| V5 | `::test_secretaria_de_otra_carrera_no_carga` y `::test_secretaria_no_carga_requisito_del_director` | VULN-002 sigue intacta (403) |
| V6 | `authentication/tests/test_rbac_permissions.py::test_ningun_recurso_ni_ambito_menciona_rol_retirado` | Ni `RBAC_MATRIX`, ni `ROW_TO_SCOPE`, ni `MAPA_INTERVENCION_POR_ROL`, ni `ROLE_CHOICES` lo contienen |
| V7 | `resoluciones/tests/…::test_copia_declaratoria_solo_decano_y_director` | Destinatarios de la copia |
| V8 | `peticiones/tests/test_migracion_0004.py` (con `MigrationExecutor`, ida y vuelta) | Conversión de catálogo y peticiones; sin cambios en estados, documentos ni hashes; la inversa restaura |
| V9 | `authentication/tests/test_migracion_0004.py` | La guarda aborta si quedan `UserRole` del rol; si no, borra el `Role`; la inversa lo recrea |
| V10 | `authentication/tests/test_retirar_cuentas_responsable_dependencia.py` | Simulación sin cambios; `--ejecutar`: cuentas inactivas, login rechazado (401), **JWT previo rechazado**, sin `UserRole`; no toca cuentas con otros roles ni con MFA confirmado; manifiesto sin secretos; la eliminación física conserva los `EventoAutenticacion` con `user=NULL` y no falla por `PROTECT` |
| V11 | `backend/tests/integration/` (PostgreSQL) | V8 a V10 sobre PostgreSQL: bloqueo y transacción reales |
| V12 | Frontend `accionesPeticion.test.ts` | Con `dependencia_emisora='SECRETARIA_CARRERA'`, la Secretaría ve "Cargar" en los requisitos de prácticas, idioma y Tesorería |
| V13 | `git grep RESPONSABLE_DEPENDENCIA` en `backend/src` (salvo migraciones `0001`/`0002` y las nuevas `0004`), `frontend/src` y `backend/openapi.yaml` | No queda ninguna referencia operativa |

### 8.2 Verificación de integridad sobre la BD de desarrollo (antes y después)

- Conteos de expedientes, peticiones, documentos, historial, observaciones, informes, declaratorias y eventos de auditoría: **deben ser iguales** antes y después.
- SHA-256 de los 34 `DocumentoEntregado` frente a su archivo en disco: todos coinciden antes y después.
- Las 24 peticiones conservan estado, fechas y documentos; solo cambia `dependencia_emisora`.
- `python manage.py check`, `makemigrations --check --dry-run` (sin migraciones pendientes) y `sqlmigrate` (sin DDL de `choices`).

### 8.3 Suites completas

- **Backend:** SQLite y PostgreSQL (CI).
- **Frontend:** `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`.
- **Línea base actual:** 234 pruebas relacionadas en verde (2026-12-06).

---

## 9. Riesgos

| # | Riesgo | Mitigación |
|---|---|---|
| R1 | **Pérdida de PDF al reconstruir el backend de `:8000`.** Hay 37 PDF solo en la capa escribible del contenedor (`docker diff`), 21 de ellos de estas 24 peticiones | Respaldo previo verificado por SHA-256 (`docker cp` a `~/Respaldos`) y restauración verificada después. **Requiere autorización** (memoria `riesgo-media-contenedor-real`) |
| R2 | Ejecutar `migrate` antes de retirar las cuentas | La guarda de `authentication/0004` aborta. Orden fijo en §11 |
| R3 | Cambio de contrato OpenAPI (desaparece un valor del enum) | Ningún cliente lo usa como entrada válida. Se regenera y se anota en el registro de cambios |
| R4 | Mayor carga semántica para la Secretaría (recibe solicitudes de Tesorería, Idiomas y Prácticas) | Es lo que dispone DEC-02. Se confirma en D1 |
| R5 | Fuga de datos entre carreras por el *fallback* global | D3 (quitarlo) |
| R6 | La eliminación física es irreversible | C1 (manifiesto) y C2 (baja lógica) antes de C3, con una autorización separada |
| R7 | Contradicción documental con la spec 001 y la constitución intocables | Nota de enmienda autorizada y DK-015 |
| R8 | Intermitencia conocida de la suite frontend (`MfaFlow.test.tsx`) | Confirmar aislando la prueba, sin atribuirla a este cambio |
| R9 | El dataset regenerado cambia sus conteos (80 → 70) y los escenarios | Adaptar las pruebas de `entorno_pruebas`; no ejecutar el seed sobre la BD real sin autorización |

---

## 10. Gobernanza: excepciones que requieren autorización expresa

| # | Cambio | Restricción afectada |
|---|---|---|
| G1 | Modificar `backend/` (servicios, modelos, seeds, dataset, pruebas, comando nuevo) | `CLAUDE.md`, máxima 1: "Frontend only. `backend/` … intocables" |
| G2 | Crear las migraciones `peticiones/0004` y `authentication/0004` | Máxima 1: "migraciones … intocables" |
| G3 | Regenerar `backend/openapi.yaml` | Máxima 1 |
| G4 | Nota de enmienda en la spec 001 (`specify.md`, `plan.md`, `tasks.md`) | Máxima 1: "specs 001 intocables" |
| G5 | Modificar la constitución (no se recomienda) | Máxima 1 |
| G6 | Operaciones de datos en la BD de desarrollo: comando de cuentas (C2 y, con un "sí" aparte, C3) y `migrate` | Instrucción de esta fase. Memoria `no-resetear-datos-del-usuario` |
| G7 | Respaldar los PDF y **reconstruir** backend y nginx de `:8000` | Memorias `riesgo-media-contenedor-real` y `reconstruir-nginx-tras-cambios` |
| G8 | Reparto DK-010 y modalidad (ordinaria o centralizada) | `CLAUDE.md`, "Distribución del trabajo" |
| G9 | Fusión `develop → main` y etiqueta COSMOS | Flujo Git, reglas 4 y 6: se pregunta aparte |

---

## 11. Orden de ejecución

Ramas desde `develop` actualizada, un commit por tarea y fusión `--no-ff` en `develop` rama por rama.

| Paso | Rama / acción | Contenido | Verificación |
|---|---|---|---|
| 0 | — | Autorizaciones G1–G8 y decisiones D1–D6 | — |
| 1 | `test/rr-caracterizacion-opcion-a` | V1, V2, V4 y V12 escritas contra el comportamiento esperado (fallan hoy en `ART235-02/03/05`) | Fallos esperados documentados |
| 2 | `fix/rr-opcion-a-dependencia-emisora` | Migración `peticiones/0004` + `solicitar_emision` (D3) + V3, V5 y V8 | Pasos 1 y 2 en verde |
| 3 | `refactor/rr-retirar-rol-autorizacion` | `ROLE_CHOICES`, `scope_filter`, `views.py` (mapa), destinatarios de la declaratoria, migración `authentication/0004` + V6, V7 y V9 + adaptación de §3.6 | Suite del backend (SQLite y PostgreSQL) |
| 4 | `feat/rr-retiro-cuentas` | Comando `retirar_cuentas_responsable_dependencia`, seeds y dataset (7 y 70 cuentas) + V10 y V11 | Suite del backend |
| 5 | `build/rr-openapi` | Regenerar `openapi.yaml` | Diff limitado al enum y a los textos |
| 6 | `refactor/rr-frontend` | §3.5 + pruebas | lint, typecheck, test y build |
| 7 | `docs/rr-dk015-retirada-rol` | §7 (más G4 si se autoriza) | Revisión |
| 8 | Operación en `:8000` (sin commit) | (a) respaldo verificado de los 37 PDF; (b) conteos y hashes antes; (c) comando en simulación → manifiesto C1; (d) C2 `--ejecutar`; (e) reconstruir backend y nginx; (f) restaurar y verificar los PDF; (g) `migrate`; (h) conteos y hashes después; (i) prueba manual: el estudiante solicita Tesorería y la Secretaría la carga | §8.2 |
| 9 | Operación C3 (solo con un "sí" aparte) | Eliminación física de las 11 cuentas | V10 sobre la BD real y conteos |
| 10 | Cierre | Bitácora con la correspondencia commit ↔ tarea ↔ integrante, hash del manifiesto y actualización de `CLAUDE.md` (estado) | Pregunta: "¿Quieres fusionar `develop` con `main`?" |

### 11.1 Reparto propuesto (DK-010)

Es solo una propuesta y **no es trabajo asignado** hasta que R0yalCode la apruebe. Las categorías se rotan según la autoría reciente en `develop`.

| Tarea | Responsable propuesto | Archivos | Commit previsto |
|---|---|---|---|
| RR-1 Pruebas de caracterización (paso 1) | R0yalCode | `peticiones/tests/test_opcion_a_emision.py`, `accionesPeticion.test.ts` | `test(peticiones): caracterizar el flujo de emisión de la Opción A` |
| RR-2 Opción A en datos y emisión (paso 2) | JuanCalopinoo | `peticiones/migrations/0004…`, `solicitar_emision.py`, `peticiones/adapters/views.py` | `fix(peticiones): aplicar DEC-02 Opción A a prácticas, idioma y Tesorería` |
| RR-3 Retirada del rol en autorización (paso 3) | 7777-C | `models.py`, `scope_filter.py`, `expedientes/views.py`, `declarar_aptitud.py`, `notification_service.py`, `authentication/migrations/0004…` y las pruebas de §3.6 | `refactor(auth): retirar RESPONSABLE_DEPENDENCIA de roles y ámbitos` |
| RR-4 Retiro de cuentas, seeds y dataset (paso 4) | Dan1el17 | Comando nuevo, `seed_initial_data.py`, `dataset.py` y pruebas de `entorno_pruebas` | `feat(auth): comando de retiro trazable de cuentas del rol retirado` |
| RR-5 Contrato y frontend (pasos 5 y 6) | JJOC3S | `openapi.yaml`, `estados.ts`, `roles.ts`, `SolicitarEmisionDialog.tsx`, `fixtures.ts` y pruebas | `build(api)…` y `refactor(frontend): retirar el rol de dependencia` |
| RR-6 Documentación y trazabilidad (paso 7) | JuanCalopinoo o 7777-C (a tu elección) | §7 | `docs(roles): registrar DK-015 y la retirada del rol` |

---

## 12. Comparación del flujo después del cambio

| Acción | Antes | Después |
|---|---|---|
| El estudiante solicita Tesorería | Notifica a `cuenta-dataset-02` (otra facultad); falla si no hay cuentas del rol | Notifica a la Secretaría de su carrera |
| La Secretaría carga Tesorería | 403 | 201, con `subido_por` registrado |
| Copia de la declaratoria | DECANO, DIRECTOR_CARRERA y el rol retirado | DECANO y DIRECTOR_CARRERA |
| Inicio de sesión de las 11 cuentas | Entra a `/no-habilitado` | Rechazado (cuenta inactiva) y, tras C3, la cuenta no existe |
| Roles del sistema | 8 | 7 |

---

## 13. Decisiones que necesito

| # | Decisión | Recomendación |
|---|---|---|
| D1 | Confirmar `SECRETARIA_CARRERA` como dependencia emisora (y destinataria de la notificación) de `ART235-02`, `-03` y `-05` | Sí: es lo que disponen DEC-02, RF-004 y CA-002 |
| D2 | Autorizaciones G1–G8 | — |
| D3 | Quitar el *fallback* global de `obtener_usuario_emisor` | Sí (evita la fuga entre carreras) |
| D4 | Renombrar la etiqueta "Dependencia emisora" del frontend (p. ej. "Tramita") | Opcional |
| D5 | Trazabilidad de las cuentas: manifiesto externo y bitácora, o ampliar los enums de auditoría | Manifiesto externo |
| D6 | `ART235-04` (director): ¿debe la Secretaría poder cargarlo, como dice DEC-02? | Fuera de este alcance. Decidir aparte |
| D7 | Eliminación física C3 tras la baja lógica C2 | Ejecutarla solo tras revisar el manifiesto |
| D8 | Reparto DK-010 y modalidad (ordinaria o centralizada) | Propuesta en §11.1 |
