# Instrucciones para los integrantes: retirada de `RESPONSABLE_DEPENDENCIA` (fase RR)

| Campo | Valor |
|---|---|
| Fecha | 2026-12-07 |
| Reparto | Aprobado por R0yalCode el 2026-12-07 ([`PLAN_EJECUCION_RR_DK010.md`](PLAN_EJECUCION_RR_DK010.md) §3 y §11) |
| Modalidad | **Ordinaria (DK-010)**: cada integrante implementa, valida, hace commit y publica **su propia** rama desde **su** equipo |
| Detalle técnico | [`PLAN_RETIRADA_RESPONSABLE_DEPENDENCIA.md`](PLAN_RETIRADA_RESPONSABLE_DEPENDENCIA.md) (archivos, líneas, migraciones y riesgos) |

## Reglas para todos

1. **Tu identidad real.** Antes del primer commit comprueba `git config user.name` y `git config user.email`. Tienen que coincidir con la tabla de `CLAUDE.md` (DK-010). Autor y committer serás tú. No uses `--author` con otra identidad ni añadas coautores que no hayan contribuido.
2. **Solo los archivos de tu ficha.** Si necesitas tocar otro archivo, avisa antes a R0yalCode: puede estar asignado a otra persona.
3. **Conventional Commits** con cuerpo técnico: qué hiciste, qué archivos, qué pruebas **ejecutaste realmente** y con qué resultado, y qué queda pendiente. Usa `git add <rutas>`, nunca `git add .`.
4. **Prohibido** `--force`, `reset --hard`, `git clean`, `rebase` de ramas publicadas y fusionar en `develop` o en `main`. La integración la hace R0yalCode.
5. **Pruebas** (README §8):
   - Backend: `cd backend && python -m pytest -ra src/apps src/core tests`.
   - Frontend: `cd frontend && npm run lint && npm run typecheck && npm run test && npm run build`.
   - CI añade PostgreSQL 16 y compara el contrato OpenAPI.
6. **Si cambias el contrato de la API** (serializadores, `choices`, textos de error en `openapi_respuestas_extra`), regenera `backend/openapi.yaml` en tu misma rama con `python manage.py spectacular --validate --file openapi.yaml`. CI lo compara con el generado.
7. **No toques** la constitución, `main`, las migraciones existentes ni el requisito `ART235-04` (fuera de alcance, D6). No crees datos de demostración nuevos.
8. **Al terminar:** publica con `git push -u origin <rama>` y avisa a R0yalCode con el hash del commit y el resultado de tus pruebas.

## Orden y dependencias

| Rama | Tareas | Empieza | Se integra |
|---|---|---|---|
| A `fix/rr-opcion-a-dependencia-emisora` | RR-1 (R0yalCode, **ya publicada**: `e750d7f`) + **RR-2** | Ya | 1.º |
| B `feat/rr-baja-cuentas-datos-demo` | **RR-4** | Ya, desde `develop` | 2.º |
| C `refactor/rr-retirar-rol-autorizacion` | **RR-3** | **Cuando A y B estén integradas** (R0yalCode avisará) | 3.º |
| D `refactor/rr-frontend-responsable-tramite` | **RR-5** | Ya, desde `develop` | Después de A |
| E `docs/rr-dk015-retirada-rol` | RR-0 (R0yalCode, ya publicado) + **RR-6** | **Cuando C esté integrada** | Al final |

---

## RR-2 · JuanCalopinoo · Opción A en datos y emisión

**Rama:** A, ya publicada con las pruebas de RR-1.

```bash
git fetch origin
git switch -c fix/rr-opcion-a-dependencia-emisora --track origin/fix/rr-opcion-a-dependencia-emisora
```

**Criterio de aceptación:**
- Las 21 pruebas de `backend/src/apps/peticiones/tests/test_opcion_a_emision.py` pasan. Hoy fallan 11, que son las que debes resolver.
- La suite completa sigue en verde.
- **No modifiques ese archivo de pruebas**: es el criterio de aceptación. Si crees que una prueba está mal, coméntalo con R0yalCode.

**Qué hay que hacer:**
1. **Migración de datos nueva**, que debe llamarse exactamente `backend/src/apps/peticiones/adapters/migrations/0004_opcion_a_dependencia_emisora.py` (la prueba V8 usa ese nombre) y depender de `0003_documentoentregado_and_more`.
   - Solo `RunPython`.
   - `CatalogoDocumental.rol_emisor_sugerido` y `PeticionDocumental.dependencia_emisora` pasan de `RESPONSABLE_DEPENDENCIA` a `SECRETARIA_CARRERA`.
   - No debe cambiar estados, fechas (`fecha_actualizacion` tampoco) ni documentos.
   - La función inversa devuelve el valor anterior a `ART235-02`, `-03` y `-05` y a sus peticiones.
   - **No edites `0002`.**
2. **`backend/src/apps/peticiones/services/solicitar_emision.py`, `obtener_usuario_emisor`:**
   - Busca solo usuarios **activos** del ámbito del expediente: la carrera para Secretaría y Dirección de Carrera; la facultad para Secretaría-Abogacía, Analista y Decanato.
   - **Elimina el respaldo** que hoy busca «el primer usuario con ese rol» de cualquier carrera (decisión D3, hallazgo H-27).
   - Una dependencia sin ámbito no tiene destinatario.
   - Si no hay destinatario, se mantiene `UsuarioEmisorNoEncontradoError`, y la vista ya responde `emisor_no_configurado`.
   - Actualiza el docstring del módulo (DEC-02, Opción A).
3. **`backend/src/apps/peticiones/adapters/views.py`:** el texto del `500` de `solicitar_emision` en `openapi_respuestas_extra` debe describir la regla nueva.
4. **Regenera `backend/openapi.yaml`.** El diff debería limitarse a ese texto.

**Pruebas:**
- Suite completa del backend (SQLite).
- Si puedes, también `tests/` con PostgreSQL 16 (`DJANGO_SETTINGS_MODULE=config.settings.test_postgres` y las variables `PG_TEST_*`; ver `.github/workflows/ci.yml`).

**Commit previsto:** `fix(peticiones): aplicar DEC-02 Opción A a prácticas, idioma y Tesorería (RR-2)`

---

## RR-4 · Dan1el17 · Baja lógica de cuentas y datos de demostración

**Rama:** B `feat/rr-baja-cuentas-datos-demo`, creada desde `develop`.

```bash
git fetch origin && git switch develop && git pull --ff-only origin develop
git switch -c feat/rr-baja-cuentas-datos-demo
```

### 1. Comando nuevo `backend/src/apps/authentication/adapters/management/commands/retirar_cuentas_responsable_dependencia.py`

- **Ámbito:** solo cuentas cuyo **único** rol sea `RESPONSABLE_DEPENDENCIA`. Excluye las que tengan MFA confirmado y nunca toca cuentas con otros roles.
- **Simulación** (modo por defecto, no modifica nada): `--manifiesto <ruta>` escribe un JSON **fuera del repositorio** y muestra su SHA-256.
  - **Campos permitidos:**
    - De las cuentas: id, usuario, correo, origen (seed o dataset), fechas de alta y de último acceso, `is_active`.
    - Ids de `UserRole`.
    - De `MfaChallenge`: id, `purpose`, `created_at`, `expires_at`, `consumed_at`.
    - De `EventoAutenticacion`: id, `tipo`, `created_at`.
    - De `NotificacionInterna`: id, título, número de expediente, id de petición, fecha y `leida`.
    - Filas de `RegistroDatasetSintetico` de esas cuentas.
  - **Campos prohibidos:** contraseña o hash, cédula, `token_hash`, secretos TOTP, códigos de recuperación, `ip`, `user_agent` y `detalle`.
- **`--ejecutar --confirmar`:** en una sola transacción, `is_active=False` y borrado de sus `UserRole`.
  - **No cambies la contraseña** ni borres ningún otro dato: notificaciones, retos, eventos y registros se conservan.
  - `is_active=False` ya bloquea el login, los JWT ya emitidos, el restablecimiento de contraseña y del 2FA y los retos MFA (verificado).
- **`--revertir <manifiesto>`:** reactiva las cuentas y recrea sus `UserRole`.

### 2. Seeds y dataset

- **`seed_initial_data.py`:** quita la cuenta `responsable_practicas` (quedan 7).
- **`backend/src/apps/entorno_pruebas/dataset.py`:** quita el rol de `ROLES`, de las etiquetas y de `AMBITO_FACULTAD` (quedan 70 cuentas).

### 3. Pruebas

**Nuevas** en `backend/src/apps/authentication/tests/test_retirar_cuentas_responsable_dependencia.py`:
- La simulación no cambia nada.
- El manifiesto no contiene campos prohibidos: la prueba debe recorrer sus claves.
- `--ejecutar`:
  - Deja las cuentas inactivas y sin rol.
  - El login por correo se rechaza.
  - Un JWT emitido antes de la baja recibe 401.
  - El restablecimiento de contraseña no tiene efecto.
  - Las cuentas con otros roles o con MFA confirmado quedan intactas.
  - Los registros relacionados se conservan.
- `--revertir` restaura.

**A adaptar:**
- `authentication/tests/test_seed_initial_data.py:50` (8 → 7).
- `backend/tests/integration/test_proteccion_seeders_postgres.py:80` (8 → 7).
- `entorno_pruebas/tests/test_mfa_dataset.py:37`, `:46`, `:96-97`.
- `test_proteccion_dataset.py:62`, `:79`.
- `test_seed_sgt_siaaf.py:35`, `:43-44`, `:140` (80 → 70).

**No toques** `authentication/adapters/models.py` ni la matriz RBAC: son de RR-3.

**Commits previstos:**
- `feat(auth): baja lógica trazable de las cuentas del rol retirado (RR-4)`
- `test(entorno): dataset y seeds sin el rol retirado (RR-4)`

---

## RR-3 · 7777-C · Retirada del rol en la autorización

**Rama:** C `refactor/rr-retirar-rol-autorizacion`. **Créala desde `develop` cuando R0yalCode confirme que A y B están integradas.**

**Qué hay que hacer:**
1. Quita el rol en:
   - `backend/src/apps/authentication/adapters/models.py:14` y `:24`
   - `backend/src/core/adapters/scope_filter.py:49`
   - `backend/src/apps/expedientes/adapters/views.py:354` (comentario) y `:364`
2. Destinatarios de la copia de la declaratoria: deja solo `["DECANO", "DIRECTOR_CARRERA"]` en `resoluciones/services/declarar_aptitud.py:72` y en `notificaciones/services/notification_service.py:308`.
3. **Migraciones nuevas:**
   - `python manage.py makemigrations` genera los `AlterField` de `choices` (`authentication` y `peticiones`).
   - En `authentication/…/0004_retirar_rol_responsable_dependencia.py`, añade un `RunPython`:
     - Si existe algún `UserRole` con ese rol, **aborta** con un mensaje que indique ejecutar primero `retirar_cuentas_responsable_dependencia`.
     - Si no, borra la fila `Role`.
     - La inversa recrea la fila sin usuarios.
   - Comprueba con `sqlmigrate` que los `choices` no generan DDL.
4. **Pruebas a adaptar** (plan técnico §3.6, sin las de RR-4):
   - `authentication/tests/test_rbac_permissions.py:183`, `:235`, `:279`, `:351`: usa un rol desconocido para el mundo cerrado.
   - `expedientes/tests/test_bandeja_expedientes.py:155-158`
   - `test_idor_isolation_expediente.py:186-189`
   - `test_iniciar_verificacion.py:340`
   - `test_mi_tramite.py:87`
   - `academico/tests/test_perfil_academico_endpoint.py:125`
   - `notificaciones/tests/test_ambito_notificaciones.py:199`, `:226`
   - `peticiones/tests/test_descargar_documento.py:263`, `:271`
   - `backend/tests/e2e/test_full_workflow.py:97-100`
5. **Pruebas nuevas:**
   - **V6:** ni `RBAC_MATRIX`, ni `ROW_TO_SCOPE`, ni `MAPA_INTERVENCION_POR_ROL`, ni `ROLE_CHOICES` contienen el rol.
   - **V7:** la copia de la declaratoria va solo a DECANO y DIRECTOR_CARRERA.
   - **V9:** la guarda de la migración aborta con `UserRole` y, sin ellos, borra el `Role`; la inversa funciona.
6. **Regenera `openapi.yaml`.** El diff debería limitarse al enum de dependencia emisora y rol emisor.

**Validación:**
- `python manage.py makemigrations --check --dry-run`
- Suite completa.
- `git grep RESPONSABLE_DEPENDENCIA backend/src`: solo debe aparecer en las migraciones históricas, en las nuevas y en el comando de RR-4.

**Commit previsto:** `refactor(auth): retirar RESPONSABLE_DEPENDENCIA de roles, ámbitos y destinatarios (RR-3)`

---

## RR-5 · JJOC3S · Frontend: «Responsable de trámite» y retirada del rol

**Rama:** D `refactor/rr-frontend-responsable-tramite`, creada desde `develop`.

**Qué hay que hacer:**
1. **Etiqueta (D4):** cambia «Dependencia emisora» por **«Responsable de trámite»** en todas las vistas:
   - `features/peticiones/PeticionesTabla.tsx:45`
   - `features/expediente/PeticionesSection.tsx:24`
   - `features/peticiones/SeguimientoPeticionPage.tsx:110`
2. **`features/peticiones/SolicitarEmisionDialog.tsx:22`:** muestra `nombreRol(peticion.dependencia_emisora)`, no el código en bruto.
3. **Textos:**
   - `features/peticiones/seguimiento.ts:20-21` y `features/dashboard/presentacion.ts:87`: deben hablar del responsable del trámite (la Secretaría o la Dirección de Carrera), sin prometer acciones de unidades externas.
   - Recuerda que con la Opción A la Secretaría **gestiona** la solicitud, pero **no emite** institucionalmente el certificado.
4. **`lib/estados.ts:56`:** quita la etiqueta del rol retirado. En `auth/roles.ts:10-13`, actualiza el comentario.
5. **`mocks/fixtures.ts:130`:** cambia `'TESORERIA'`, un valor que no existe en el backend, por `'SECRETARIA_CARRERA'`.
6. **Pruebas:**
   - En `components/layout/AppLayout.test.tsx:100-101` y `features/asistente/AsistenteFlotante.test.tsx:204`, usa `'ROL_DESCONOCIDO'`.
   - Ajusta las pruebas que buscan la etiqueta antigua.
   - Añade en `features/peticiones/accionesPeticion.test.ts` un caso: con `dependencia_emisora='SECRETARIA_CARRERA'`, la Secretaría puede cargar en prácticas, idioma y Tesorería.

**No es la etapa de interfaz gráfica:** no hagas cambios visuales ni de estilo fuera de estos textos.

**Validación:** `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`.

**Commit previsto:** `refactor(frontend): «Responsable de trámite» y retirada del rol de dependencia (RR-5)`

---

## RR-6 · JuanCalopinoo · Documentación y trazabilidad

**Rama:** E `docs/rr-dk015-retirada-rol`, ya publicada con RR-0. **Empieza cuando R0yalCode confirme que C está integrada.**

```bash
git fetch origin
git switch -c docs/rr-dk015-retirada-rol --track origin/docs/rr-dk015-retirada-rol
```

**Qué hay que hacer:**
1. **`SIAAF-KNOWLEDGE/00-CORE/DECISIONS_LOG.md`:** añade la nueva **DK-015 (2026-12-07)**.
   - Contenido: retirada de `RESPONSABLE_DEPENDENCIA` del MVP en aplicación de DEC-02, Opción A. La Secretaría de Carrera gestiona prácticas, idioma B1 y Tesorería, sin emitirlos institucionalmente. La Opción B sigue siendo una posibilidad futura no aprobada.
   - Cierra la parte de DK-007 que se refiere al rol.
2. **`docs/planificacion-backend/REGISTRO_DECISIONES_TECNICAS.md:86`:** DP-07 pasa a «Cerrada: no aplica al MVP (DK-015)». **Conserva el texto original.**
3. **Bóveda:** resuelve con referencia a DK-015:
   - GAP-RBAC-01 (`05-EXECUTION/BLOCKED_TASKS.md:42`)
   - C-15 (`13-TRACEABILITY/DOCUMENT_TRACEABILITY.md:30`)

   Actualiza también:
   - `02-BACKEND/PERMISSIONS_ROLES.md`
   - `12-DEGREE-PROCESSES/REQUESTS_AND_APPLICATIONS.md`
   - `08-OPERATIONS/INITIAL_DATA.md:130`
   - `00-CORE/{SYSTEM,CURRENT_STATE,PROJECT_OVERVIEW}.md`
   - `01-ARCHITECTURE/API_CONTRACTS.md`
4. **Resto del repositorio:**
   - `README.md:227`, `:448`
   - `CLAUDE.md` (estado)
   - `docs/06-seguridad/autorizacion.md:32`
   - `docs/autenticacion/flujo-autenticacion.md:91`
   - `docs/02-arquitectura/c4/contexto.md:37`
   - `docs/03-modulos/modulo-core.md:16`
   - `docs/auditoria-backend/MATRIZ_PERMISOS_ROLES.md`

   Todo pasa a 7 roles, con una nota de retirada.
5. **Specs 003:** CL-07 e INC-03 pasan a «Resuelto: retirado (DK-015)»; en §5.4, quita el rol con una nota.
6. **Spec 001 (G4 autorizado):** solo una **nota de enmienda** junto al texto de `specify.md:150`, `plan.md:38`/`:53` y `tasks.md:227`/`:284`: «Retirado del MVP por DK-015 (2026-12-07); Opción B de DEC-02 como posibilidad futura». **No borres el texto histórico.**
7. **No modifiques** la constitución, DEC-02 ni los informes históricos fechados (`docs/auditoria-backend/*`, `docs/sprint-S1/*`, `SIAAF-KNOWLEDGE/90-ORIGINAL-SOURCES/*`).

**Validación:** enlaces correctos; `git grep RESPONSABLE_DEPENDENCIA` solo en registros históricos, en las migraciones y en el comando de RR-4.

**Commit previsto:** `docs(roles): registrar DK-015 y la retirada del rol (RR-6)`
