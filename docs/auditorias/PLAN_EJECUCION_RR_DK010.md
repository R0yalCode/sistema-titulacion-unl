# Plan de ejecución de la retirada de `RESPONSABLE_DEPENDENCIA` (DK-010, modalidad ordinaria)

| Campo                   | Valor                                                                                                                                                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fecha                   | 2026-12-07                                                                                                                                                                                                                    |
| Base                    | `PLAN_RETIRADA_RESPONSABLE_DEPENDENCIA.md` (técnico) y `AUDITORIA_ROL_RESPONSABLE_DEPENDENCIA.md`                                                                                                                             |
| Instrucciones aplicadas | Respuesta del responsable del 2026-12-07: reparto RR-1 a RR-6, **modalidad ordinaria** (cada integrante hace sus commits con su identidad real), dejar solo `main` y `develop`, 37 PDF reclasificados como archivos de prueba |
| Estado                  | **En ejecución.** Reparto aprobado el 2026-12-07; decisiones del responsable en §11. Las autorizaciones de §10 quedan como registro de lo que se pidió                                                                        |
| Referencia de código    | `origin/develop` @ `eb9ddd7`, sincronizada con `develop` local (0/0). `main` también 0/0 con `origin/main`                                                                                                                    |

---

## 1. Cambios respecto al plan técnico

| # | Cambio | Motivo |
|---|---|---|
| C1 | **Modalidad ordinaria**: cada integrante implementa, valida, hace commit con su identidad real (autor = committer) y publica su rama. Claude Code no escribe el código de las tareas de otros integrantes | Instrucción del responsable y DK-010 (`GIT_POLICY.md` § Equipo y autoría, regla 1) |
| C2 | **OpenAPI se regenera en la rama que cambia el contrato** (RR-2: texto del error; RR-3: enum). No hay una rama "solo OpenAPI" | CI compara `openapi.yaml` con el generado (`.github/workflows/ci.yml:157-158`): una rama sin regenerar falla |
| C3 | **RR-1 y RR-2 comparten la rama A** (dos commits de autores distintos) y se integran juntas | Las pruebas de RR-1 fallan sin la corrección de RR-2 (11 fallos verificados sobre `develop`): integrarlas solas dejaría `develop` en rojo |
| C4 | **RR-4 se integra antes que RR-3** | La migración de RR-3 aborta si quedan cuentas con el rol; los seeds y el dataset de RR-4 dejan de crearlas |
| C5 | **La baja lógica no toca contraseñas**: `is_active=False` y retirada de `UserRole` | Verificado: `is_active=False` bloquea el login por correo (`identity_providers.py:42`), los JWT ya emitidos (SimpleJWT 5.5.1, `CHECK_USER_IS_ACTIVE=True`), el restablecimiento de contraseña (`password_reset.py:49`, `:108`), el restablecimiento del 2FA (`mfa_reset.py:145`) y los retos MFA (`mfa.py:247`). Así la baja es reversible por completo |
| C6 | **Los 37 PDF son archivos de prueba** (§6) | Reclasificación del responsable. Verificado: los 37 pertenecen a expedientes del dataset `seed_sgt_siaaf` |

---

## 2. Trabajo ya realizado en esta sesión y cómo encaja con la modalidad ordinaria

En la sesión del responsable (R0yalCode), con Claude Code como herramienta, hay **cambios sin commit** en el worktree `~/Documentos/sgt-siaaf-rr` (rama local `fix/rr-opcion-a-dependencia-emisora`, sin publicar). Están verificados: 985 pruebas en SQLite y 207 en PostgreSQL.

| Archivo | Corresponde a |
|---|---|
| `backend/src/apps/peticiones/tests/test_opcion_a_emision.py` (21 pruebas) | **RR-1** (R0yalCode) |
| `backend/src/apps/peticiones/adapters/migrations/0004_opcion_a_dependencia_emisora.py`, `services/solicitar_emision.py`, `adapters/views.py`, `openapi.yaml` | **RR-2** (JuanCalopinoo) |

**Conflicto con la modalidad ordinaria.** La corrección de RR-2 no la escribió JuanCalopinoo, así que no puede llevar su autoría, y entregársela para que la commitee como propia sería atribuirle un trabajo que no hizo.

- **Opción recomendada (O-1):**
  - El responsable hace commit **solo de RR-1** (las pruebas), que se produjo en su sesión.
  - Los archivos de RR-2 se retiran del worktree y se guardan como **parche de referencia privado** (`~/Respaldos/sgt-siaaf/2026-12-07_rr-referencia-rr2.patch`). No se entrega a ningún integrante para hacer commit con él.
  - JuanCalopinoo implementa RR-2 con la ficha §4 y las pruebas de RR-1 como criterio de aceptación.
- **Opción alternativa (O-2):** reasignar RR-2 a R0yalCode (su sesión ya lo produjo) y dar a JuanCalopinoo otra tarea. Esto **cambia el reparto** y requiere tu aprobación.

---

## 3. Reparto (plantilla de `GIT_POLICY.md` § Distribución de tareas)

Estado de todas las filas: **propuesta**. Pasan a *asignada* cuando la apruebes de forma expresa (§10, A1).

| Tarea | Responsable | Rama | Archivos / componentes | Resultado esperado | Pruebas y validaciones | Commit previsto (autor = committer) |
|---|---|---|---|---|---|---|
| **RR-1** Pruebas de caracterización de la Opción A | R0yalCode | A `fix/rr-opcion-a-dependencia-emisora` | `peticiones/tests/test_opcion_a_emision.py` | 21 pruebas (V1–V5, V8) que fallan en `develop` y pasan con RR-2 | Fallan sin RR-2 (11) y pasan con RR-2 (21) | `test(peticiones): caracterizar la emisión y la carga de la Opción A (RR-1)` |
| **RR-2** Opción A en datos y emisión | JuanCalopinoo | A (mismo) | `peticiones/adapters/migrations/0004_opcion_a_dependencia_emisora.py`, `peticiones/services/solicitar_emision.py`, `peticiones/adapters/views.py` (texto del 500), `backend/openapi.yaml` | Prácticas, idioma B1 y Tesorería pasan a la Secretaría de Carrera; sin *fallback* fuera del ámbito (D3/H-27); solo usuarios activos; migración reversible | RR-1 en verde; suite SQLite y PostgreSQL; `spectacular --validate` y diff vacío | `fix(peticiones): aplicar DEC-02 Opción A a prácticas, idioma y Tesorería (RR-2)` |
| **RR-4** Baja lógica de cuentas y datos de demostración | Dan1el17 | B `feat/rr-baja-cuentas-datos-demo` | **N** `authentication/adapters/management/commands/retirar_cuentas_responsable_dependencia.py`; `seed_initial_data.py:56-60`; `entorno_pruebas/dataset.py:29`, `:42`, `:113`; pruebas `test_seed_initial_data.py:50`, `tests/integration/test_proteccion_seeders_postgres.py:80`, `entorno_pruebas/tests/{test_mfa_dataset.py:37,46,96-97; test_proteccion_dataset.py:62,79; test_seed_sgt_siaaf.py:35,43-44,140}`; **N** `authentication/tests/test_retirar_cuentas_responsable_dependencia.py` | Comando con tres modos: simulación (manifiesto), `--ejecutar --confirmar` (baja lógica) y `--revertir <manifiesto>`. Seeds con 7 cuentas y dataset con 70 | V10 (§5) en SQLite y PostgreSQL; el seed no recrea el rol | `feat(auth): baja lógica trazable de las cuentas del rol retirado (RR-4)` y `test(entorno): dataset y seeds sin el rol retirado (RR-4)` |
| **RR-3** Retirada del rol en autorización | 7777-C | C `refactor/rr-retirar-rol-autorizacion` (después de A y B) | `authentication/adapters/models.py:14`, `:24`; `core/adapters/scope_filter.py:49`; `expedientes/adapters/views.py:354`, `:364`; `resoluciones/services/declarar_aptitud.py:72`; `notificaciones/services/notification_service.py:308`; **N** `authentication/migrations/0004_retirar_rol_responsable_dependencia.py` (`AlterField` + guarda + borrado de la fila `Role`); **N** `peticiones/migrations/0005_…` (`AlterField` de `choices`); `openapi.yaml` (enum); pruebas del plan técnico §3.6 (excepto las de RR-4) | El rol no aparece en enum, ámbitos, bandeja ni destinatarios; la migración aborta si quedan `UserRole` | V6, V7, V9, V13; `makemigrations --check`; `sqlmigrate` sin DDL; suite SQLite y PostgreSQL; diff de OpenAPI limitado al enum | `refactor(auth): retirar RESPONSABLE_DEPENDENCIA de roles, ámbitos y destinatarios (RR-3)` |
| **RR-5** Frontend: retirada y «Responsable de trámite» (D4) | JJOC3S | D `refactor/rr-frontend-responsable-tramite` | `lib/estados.ts:56`; `auth/roles.ts:10-13`; etiquetas en `PeticionesTabla.tsx:45`, `expediente/PeticionesSection.tsx:24` y `SeguimientoPeticionPage.tsx:110`; `SolicitarEmisionDialog.tsx:22` (`nombreRol`); textos en `peticiones/seguimiento.ts:20-21` y `dashboard/presentacion.ts:87`; `mocks/fixtures.ts:130` (`TESORERIA` → `SECRETARIA_CARRERA`); pruebas `AppLayout.test.tsx:100-101`, `AsistenteFlotante.test.tsx:204`, `SeguimientoPeticionPage.test.tsx` y V12 en `accionesPeticion.test.ts` | Etiqueta coherente en todas las vistas; sin el rol; sin valores inexistentes | `npm run lint`, `typecheck`, `test` y `build` | `refactor(frontend): «Responsable de trámite» y retirada del rol de dependencia (RR-5)` |
| **RR-6** Documentación y trazabilidad | **JuanCalopinoo o 7777-C** (pendiente de tu elección; recomiendo JuanCalopinoo por carga) | E `docs/rr-dk015-retirada-rol` (último) | Plan técnico §7: DK-015, DP-07 cerrada, GAP-RBAC-01, C-15, `PERMISSIONS_ROLES`, `REQUESTS_AND_APPLICATIONS`, `INITIAL_DATA`, README, `CLAUDE.md` (estado), `docs/06-seguridad`, `docs/autenticacion`, `docs/02-arquitectura`, `docs/03-modulos`, `MATRIZ_PERMISOS_ROLES`; specs 003 (CL-07, INC-03, §5.4); **nota de enmienda** en spec 001 (G4 autorizado), sin borrar el texto histórico; **sin tocar la constitución** | Documentación sin el rol como operativo del MVP; DEC-02 intacta; enmienda fechada | Revisión de enlaces; `git grep` del rol solo en registros históricos | `docs(roles): registrar DK-015 y la retirada del rol (RR-6)` |
| **RR-0** Informes de auditoría y planes | R0yalCode | E (mismo) | `docs/auditorias/{AUDITORIA_ROL_RESPONSABLE_DEPENDENCIA, PLAN_RETIRADA_RESPONSABLE_DEPENDENCIA, PLAN_EJECUCION_RR_DK010}.md` (hoy sin seguimiento en el árbol principal) | Informes versionados | — | `docs(auditorias): auditoría y plan de retirada del rol de dependencia (RR-0)` |

**Carga y rotación** (según la autoría en `develop` desde el 2026-11-20):

| Integrante    | Tarea                                              | Comentario                                                  |
| ------------- | -------------------------------------------------- | ----------------------------------------------------------- |
| R0yalCode     | Pruebas + informes                                 | Ya tiene muchos commits de documentación; aquí hace pruebas |
| JuanCalopinoo | Backend de dominio (+ documentación, si lo eliges) | —                                                           |
| 7777-C        | Autorización                                       | Coherente con su trabajo de seguridad                       |
| Dan1el17      | Datos y comandos                                   | —                                                           |
| JJOC3S        | Frontend                                           | Sin pruebas ni documentación esta vez                       |

**Archivos compartidos:** `openapi.yaml` lo tocan A y C, en secuencia. Ningún otro archivo lo modifican dos ramas.

---

## 4. Fichas para cada integrante (criterios de aceptación)

- **RR-2 (JuanCalopinoo):**
  - Migración solo con `RunPython`; la inversa restaura los 3 códigos base y sus peticiones.
  - `update()` sin alterar `fecha_actualizacion`, estados ni documentos.
  - `obtener_usuario_emisor`:
    - Busca usuarios activos de la carrera (Secretaría, Dirección) o de la facultad (Secretaría-Abogacía, Analista, Decanato).
    - En cualquier otro caso, no hay destinatario.
    - Sin respaldo global.
  - Regenerar `openapi.yaml` con `manage.py spectacular --validate --file openapi.yaml`.
  - **Aceptación:** las 21 pruebas de RR-1 en verde y ninguna regresión.
- **RR-4 (Dan1el17):**
  - Antes de hacer nada, el comando filtra las cuentas cuyo **único** rol sea `RESPONSABLE_DEPENDENCIA` y excluye las que tengan MFA confirmado.
  - **Simulación:**
    - Escribe el manifiesto JSON en una ruta indicada fuera del repositorio.
    - **Campos permitidos:** id, usuario, correo, origen y fechas de la cuenta; ids de `UserRole`; de `MfaChallenge`, ids, `purpose` y fechas; de `EventoAutenticacion`, ids, `tipo` y fecha; de las notificaciones, ids, título, expediente, petición, fecha y si se leyó; filas de `RegistroDatasetSintetico`.
    - **Campos prohibidos:** contraseña o hash, cédula, `token_hash`, secretos TOTP, códigos de recuperación, IP y *user agent*.
    - Imprime el SHA-256 del manifiesto.
  - **`--ejecutar --confirmar`:** en una transacción, `is_active=False` y borrado de sus `UserRole`. No modifica la contraseña ni borra ningún otro dato.
  - **`--revertir`:** desde el manifiesto, reactiva las cuentas y recrea sus `UserRole`.
  - Quitar el rol de `seed_initial_data` y del dataset.
- **RR-3 (7777-C):**
  - `makemigrations` genera los `AlterField`. A `authentication/0004` se le añade un `RunPython` que aborta con un mensaje que remite al comando de RR-4 si existe algún `UserRole` del rol; si no, borra la fila `Role`. La inversa la recrea sin usuarios.
  - Mantener el docstring de `declarar_aptitud.py:67`, que ya coincide con el código.
  - La lista de pruebas a adaptar está en el plan técnico §3.6, sin las de RR-4.
- **RR-5 (JJOC3S):**
  - Sustituir «Dependencia emisora» por «Responsable de trámite» en las 3 vistas y el diálogo.
  - Los textos de `seguimiento.ts` y `presentacion.ts` hablan de «la dependencia emisora» o «la dependencia»; pasan a hablar de «la Secretaría o Dirección de Carrera» o de «el responsable del trámite», sin prometer acciones de unidades externas.
  - Usar `'ROL_DESCONOCIDO'` en las pruebas de rol sin capacidades.
- **RR-6:** registrar DK-015 como decisión nueva, que aplica DEC-02 y retira el rol. Cerrar DP-07 como «no aplica al MVP». No reescribir DEC-02 ni los informes fechados. La enmienda de la spec 001 se añade como nota junto al texto.

---

## 5. Verificaciones por fase

| Fase | Verificación |
|---|---|
| A | V1–V5 y V8; las 11 pruebas que fallan en `develop` pasan; suite SQLite (`src/apps src/core tests`, con el repositorio completo montado) y PostgreSQL 16; OpenAPI validado y sin diferencias |
| B (V10) | La simulación no modifica nada. `--ejecutar`: cuentas inactivas; login por correo → rechazo; JWT emitido antes → 401; restablecimiento de contraseña o 2FA → sin efecto; sin `UserRole`. Las cuentas con otros roles, con MFA confirmado y las del resto del dataset quedan intactas. `--revertir` restaura. El manifiesto no contiene campos prohibidos (prueba que inspecciona las claves) |
| C | V6, V7, V9 y V13; `makemigrations --check --dry-run`; `sqlmigrate` sin DDL de `choices`; la guarda aborta con `UserRole` presente |
| D | lint, typecheck, test y build; V12 (la Secretaría ve «Cargar» en prácticas, idioma y Tesorería) |
| E | `git grep RESPONSABLE_DEPENDENCIA` solo en migraciones `0001`/`0002`, en las nuevas `0004`, en el comando RR-4 y en registros históricos fechados |
| Integración | Tras cada merge en `develop`: suites backend (SQLite y PostgreSQL) y frontend completas |

---

## 6. Entorno `:8000`: operaciones después de integrar A, B y C

Las ejecuta la sesión del responsable. No generan commits.

| Paso | Operación | Verificación |
|---|---|---|
| O1 | Conteos y hashes **antes**: expedientes, peticiones (40), documentos (34), historial, observaciones, informes, declaratorias, eventos de auditoría y notificaciones; SHA-256 de los 37 PDF | Instantánea guardada en `~/Respaldos/...` |
| O2 | Reconstruir **solo** backend y nginx con el código de `develop` | Servicios arriba; `manage.py check` |
| O3 | **PDF de prueba (37)**: identificados (los 37 son del dataset `seed_sgt_siaaf`; ver más abajo). Se pierden al recrear el contenedor. **Recomendación: restaurarlos desde el respaldo verificado** (`2026-12-07_rr-fase0-media-contenedor`), porque 37 filas de la BD los referencian y la regla es no borrar documentos ni registros. Restaurar no cuesta nada y evita que la descarga dé `documento_integridad_comprometida`. Si prefieres no restaurarlos, esas 37 filas quedarían apuntando a archivos inexistentes | Hash de los 37 contra el respaldo y contra la BD (34 + 3) |
| O4 | `retirar_cuentas_responsable_dependencia` en simulación → manifiesto | Inspección de claves (sin datos prohibidos); SHA-256 anotado en la bitácora |
| O5 | El mismo comando con `--ejecutar --confirmar` (baja lógica) | 11 cuentas inactivas y sin `UserRole`; las otras 70 cuentas, intactas |
| O6 | `migrate`, que aplica `peticiones/0004` → `peticiones/0005` → `authentication/0004`. La guarda exige O5 | `showmigrations`; 24 peticiones y 3 filas del catálogo en `SECRETARIA_CARRERA`; fila `Role` eliminada |
| O7 | Conteos y hashes **después** | Iguales a O1, salvo `dependencia_emisora` y `UserRole` (−11) |
| O8 | Prueba manual en `http://localhost:8000` | El estudiante solicita Tesorería → la Secretaría de su carrera recibe el aviso → la Secretaría carga el PDF; una cuenta retirada no puede entrar |

**Clasificación de los 37 PDF (lectura del 2026-12-07):**
- 34 `DocumentoEntregado`, 2 informes y 1 declaratoria.
- **Los 37 pertenecen a expedientes del dataset sintético `seed_sgt_siaaf`.**
- No hay ningún documento de cuentas ajenas al conjunto de prueba.

**Fuera del alcance** (solo se registra):
- La causa raíz es que el volumen `media_data` está montado en `/app/backend/media`, pero la aplicación escribe en `/app/backend/src/media`.
- Los 6.873 PDF que la imagen copia de `backend/src/media` del host (carpeta ignorada por git) no están referenciados en la BD.

Ambas cosas requieren una tarea de infraestructura aparte.

---

## 7. Efectos de una futura eliminación física de las 11 cuentas (no autorizada)

Datos de la BD de desarrollo a 2026-12-07:

| Relación | `on_delete` | Filas | Efecto |
|---|---|---|---|
| `NotificacionInterna.usuario_destino` | CASCADE | 24 (19 "Solicitud de emisión", todas de `cuenta-dataset-02`; 5 "Copia: Declaratoria"; 0 leídas) | **Se borrarían.** Quedan descritas en el manifiesto |
| `MfaChallenge.user` | CASCADE | 15 (`sgtdemo.responsable_practicas` 4, `cuenta-dataset-05` 2, el resto 1) | Se borrarían (retos caducados) |
| `UserRole.user` | CASCADE | 11 (0 después de la baja lógica) | — |
| `EventoAutenticacion.user` | SET_NULL | 23, todos de `sgtdemo.responsable_practicas`: 7 `MFA_RESTABLECIDO`, 4 `LOGIN_EXITOSO`, 4 `MFA_REGISTRO_INICIADO`, 4 `MFA_REGISTRO_COMPLETADO` y 4 `MFA_VERIFICACION_FALLIDA` | Se conservan con `user=NULL`; la correspondencia queda en el manifiesto por id de evento |
| `RegistroDatasetSintetico` (`objeto_id` en texto) | — | 10 | Habría que borrarlas explícitamente para no dejar referencias colgantes |
| Relaciones `PROTECT` (documentos, auditoría, historial, observaciones, checklist, informes, declaratorias, expedientes, catálogo académico) | PROTECT | 0 | No bloquean la eliminación |

Si se autoriza, se ejecutaría en una transacción, con un manifiesto nuevo antes y la verificación de conteos después.

---

## 8. Integración en `develop` (sesión del responsable)

1. Por cada rama publicada por un integrante:
   - **Autores:** `git log --format='%an <%ae> | %cn <%ce>' origin/develop..origin/<rama>`. Autor y committer deben coincidir con la tabla DK-010 y con la tarea asignada; nada de Claude ni de coautores no declarados.
   - **Contenido:** los archivos de cada commit están dentro de su ficha (`git show --stat`), sin cambios ajenos.
   - **Mensajes:** Conventional Commits con cuerpo técnico.
   - **Pruebas** de la fase (§5).
2. `git switch develop && git pull --ff-only` y luego `git merge --no-ff origin/<rama>`, con un mensaje de merge que tenga título y descripción (qué integra y cómo se validó). Orden: **A → B → C → D → E**. D puede integrarse en cualquier momento después de A.
3. Suites completas sobre `develop` y `git push origin develop`.
4. Comprobar `git log --first-parent develop` (un merge por rama) y `git log origin/develop --format='%h %an %s'`: cada commit de cada integrante debe verse por separado. Comprobar `git rev-list --left-right --count develop...origin/develop` = `0 0`.
5. **`main` no se toca.**

Un detalle práctico: `develop` está activa en el worktree `~/Documentos/sgt-siaaf-integracion-develop` (limpio), y git no deja activar la misma rama en dos worktrees. La integración se hace en ese worktree, o se retira primero (§9).

---

## 9. Limpieza de ramas para dejar solo `main` y `develop`

Inventario del 2026-12-07, después de `git fetch --prune`:

| Referencia | Commits exclusivos frente a `origin/develop` | Remota | Worktree | Propuesta |
|---|---|---|---|---|
| `main` / `develop` | 0 / 0 (sincronizadas) | sí | `develop` en `sgt-siaaf-integracion-develop` | **Conservar** |
| Ramas A–E (RR) | — | Las publicarán los integrantes | `sgt-siaaf-rr` (A) | Tras integrar y verificar (DK-013): `git branch -d` y después `git push origin --delete`; comprobar que sus commits se alcanzan desde `develop` |
| `fix/rr-opcion-a-dependencia-emisora` (local, sin publicar) | 0 (cambios sin commit) | no | `sgt-siaaf-rr` | Será la rama A |
| `docs/cierre-limpieza-ramas-2026-12-03` | **1** (`a0fe9ed`, R0yalCode, documentación del cierre de RF-1) | sí | `sgt-siaaf-docs-limpieza` (limpio) | **No se puede borrar todavía: tiene trabajo sin integrar.** Propuesta: integrarla en `develop` (`--no-ff`), después borrarla (local y remota) y retirar su worktree |
| `feat/dashboard-estudiante` | 0 | no | **Árbol principal**, con **258 cambios sin commit** (declarados obsoletos en el rescate del 2026-11-26, salvo documentación; respaldados en `refs/respaldo/rescate-fase0-2026-11-26_162654` y `~/Respaldos`) y los 3 informes de `docs/auditorias` | **No se puede borrar mientras esté activa en el árbol principal.** Propuesta: mover los informes a la rama E (RR-0); guardar los 258 cambios con `git stash push -u` (reversible), sin descartarlos; activar `develop` en el árbol principal (antes hay que retirar el worktree de integración); `git branch -d feat/dashboard-estudiante` |
| Worktrees `sgt-siaaf-integracion-develop`, `sgt-siaaf-docs-limpieza`, `sgt-siaaf-rr` | — | — | — | `git worktree remove` solo si están limpios y su rama ya está integrada (no borra commits) |
| `refs/respaldo/…`, `refs/stash` (1 entrada), etiquetas `v0.3.0`–`v0.5.0` | — | — | — | **No son ramas. Se conservan** (las etiquetas son inmutables) |

Resultado final: ramas locales y remotas = `main` y `develop`.

---

## 10. Autorizaciones solicitadas (registro; resueltas en §11)

| # | Qué necesito | Recomendación |
|---|---|---|
| A1 | **Aprobación expresa del reparto** RR-0 a RR-6 de §3 (DK-010 exige aprobación expresa; hoy todas las filas son propuesta) | — |
| A2 | Responsable de **RR-6**: JuanCalopinoo o 7777-C | JuanCalopinoo |
| A3 | Cómo tratar el código de RR-2 ya escrito en tu sesión: **O-1** (parche de referencia privado y JuanCalopinoo lo implementa) u **O-2** (RR-2 para R0yalCode y otra tarea para JuanCalopinoo) | O-1 |
| A4 | Confirmar que RR-1 y RR-0 se hacen commit con tu identidad (R0yalCode), como trabajo de tu sesión con Claude Code como herramienta | — |
| A5 | Que los integrantes publiquen sus ramas A–E en `origin`. Tienen que hacerlo ellos desde sus equipos | — |
| A6 | Integrar `docs/cierre-limpieza-ramas-2026-12-03` en `develop` antes de borrarla | Sí |
| A7 | `git stash push -u` de los 258 cambios del árbol principal y cambio de ese árbol a `develop` | Sí (reversible) |
| A8 | Operaciones O1–O8 en `:8000`: reconstruir backend y nginx, restaurar los 37 PDF (O3), baja lógica de las 11 cuentas y `migrate` | Restaurar los PDF (O3) |
| A9 | Borrar las ramas temporales integradas y retirar los worktrees limpios (§9) | Tras verificar |
| — | **No incluido**: eliminación física de cuentas, cambios en `ART235-04` (D6, análisis aparte), constitución, `main` y COSMOS | — |

**Criterio de cierre de la etapa:** A–E integradas en `develop` y verificadas; O1–O8 correctas; `develop` = `origin/develop`; solo existen `main` y `develop`. Hasta entonces no empieza la etapa de interfaz gráfica, que irá en ramas propias y sin mezclarse con esta retirada.

---

## 11. Decisiones del responsable (2026-12-07)

| # | Decisión |
|---|---|
| A1 | **Aprobado** el reparto RR-0 a RR-6 de §3, en modalidad ordinaria. Las filas pasan de *propuesta* a *asignada* |
| A2 | RR-6 asignado a **JuanCalopinoo** |
| A3 | **O-1**: R0yalCode conserva solo las pruebas de RR-1. La implementación de RR-2 de la sesión del responsable queda como referencia privada (`~/Respaldos`, fuera del repositorio), no se entrega ni se atribuye a JuanCalopinoo, y JuanCalopinoo implementa RR-2 por su cuenta con las 21 pruebas de RR-1 como criterio de aceptación |
| A4 | R0yalCode hace los commits de RR-0 y RR-1 con su identidad Git, solo con los cambios que realizó |
| A5 | Cada integrante implementa, valida, hace commit y publica su rama desde su equipo, con autor y committer reales coincidentes |
| A6 | Autorizada la integración de `docs/cierre-limpieza-ramas-2026-12-03`, previa verificación |
| A7 | **No** se ejecuta `git stash push -u` todavía: primero, inventario de los 258 cambios, verificación del respaldo y separación de los informes RR-0 |
| A8 | O1–O8 por etapas: integrar A, B y C → O1 → O2/O3 (reconstruir y **restaurar** los 37 PDF de prueba para mantener la integridad) → O4 (manifiesto, para revisión) → O5 (baja lógica, tras revisar el manifiesto) → O6 → O7/O8. **Sin eliminación física** de cuentas ni de sus registros relacionados |
| A9 | Limpieza autorizada solo para ramas temporales integradas, con sus commits alcanzables desde `develop` y sin trabajo exclusivo. Se conservan los respaldos y las etiquetas. Objetivo: solo `main` y `develop`, en local y en remoto |

Reglas que se mantienen: no modificar `main`; no fusionar ramas sin verificar; autoría individual (DK-010); `--no-ff`; no descartar cambios ajenos; no eliminar datos de negocio ni documentos; no empezar la etapa de interfaz gráfica.

Las instrucciones individuales están en [`INSTRUCCIONES_RR_INTEGRANTES.md`](INSTRUCCIONES_RR_INTEGRANTES.md).

---

## 12. Ejecución (2026-12-07)

Tras la aprobación de §11, el responsable indicó expresamente que Claude Code ejecutara las tareas y generara los commits con `--author` del integrante asignado, con R0yalCode como committer. Es la **modalidad centralizada** de DK-010 según `CLAUDE.md`, coherente con RG-001. Las instrucciones de [`INSTRUCCIONES_RR_INTEGRANTES.md`](INSTRUCCIONES_RR_INTEGRANTES.md) sirvieron de especificación. Cada commit incluye la línea `Modalidad:`.

| Tarea | Responsable | Commit | Integración |
|---|---|---|---|
| RR-1 | R0yalCode | `e750d7f` | `dc01db6` (A) |
| RR-2 | JuanCalopinoo | `6af0145` | `dc01db6` (A) |
| RR-4 | Dan1el17 | `73aa297`, `29515ce` | `bd97073` (B) |
| RR-3 | 7777-C | `a4eb2b2` | `24b05a1` (C) |
| RR-5 | JJOC3S | `91cd122` | `5813a5d` (D) |
| RR-0 | R0yalCode | `b90637e` | rama E |
| RR-6 | JuanCalopinoo | rama E | rama E |

Desviaciones menores respecto a §3–§4:
- `authentication` ya tenía una `0004`, así que la migración del rol es la `0005`.
- No depende de `peticiones/0004`: son independientes, y esa dependencia rompía el estado intermedio de la prueba V8.
- La migración de `choices` de `peticiones` es la `0005`.
- El segundo commit de RR-4 es de tipo `refactor(seeds)`, porque cambia datos de demostración.
- Las pruebas de mundo cerrado usan `ROL_DESCONOCIDO` en lugar de quitar el caso.
- RR-6 no modifica `CLAUDE.md`, `AGENTS.md` ni `GIT_POLICY.md`, porque el responsable tiene cambios propios sin publicar en ellos.

Commits por integrante en el ciclo RR (RG-001 §5):

| Integrante | Commits |
|---|---|
| R0yalCode | 2 |
| JuanCalopinoo | 2 |
| Dan1el17 | 2 |
| JJOC3S | 1 |
| 7777-C | 1 |

Diferencia máxima: 1. Bitácora: `SIAAF-KNOWLEDGE/09-SESSION-LOGS/2026/2026-12-07-retirada-responsable-dependencia.md`.
