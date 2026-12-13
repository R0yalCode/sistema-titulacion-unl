# Demostración institucional integral

Fecha: 2026-12-12. Rama `feat/demo-institucional-integral`, desde `develop` `45e3244`. **Activa en `http://localhost:8000`; sin integrar en `develop`** hasta que el responsable lo autorice.

## 1. Qué cambió

| Área | Antes | Ahora |
|---|---|---|
| Lectura de los PDF | Abogado, Analista y Decano recibían 403 o 404 (H-07) | Leen los de su facultad, con visor integrado y descarga. También la Providencia N° 590 y el Memorando N° 162 |
| Secretaría de Carrera | Sin bandeja; solo avisos | Ve los expedientes de su carrera, carga lo solicitado, corrige lo observado y escribe al estudiante |
| Corrección de documentos | La pantalla decía que no era posible en línea | El estudiante y la Secretaría corrigen desde el aviso o el expediente, con el motivo a la vista |
| Notificaciones | Todas iguales; solo se marcaban como leídas | Cuatro categorías, acción directa y cierre automático al atender la tarea |
| Mensajería | No existía | Interna, entre cualquier par de usuarios activos, privada y persistente |
| Datos de prueba | Nombres genéricos | Identidades ficticias coherentes en la cuenta, el expediente y los PDF |

Detalle: [mensajería](../03-modulos/modulo-mensajeria.md), [notificaciones](../04-api/endpoints/notificaciones.md), [permisos](../06-seguridad/roles-permisos.md) y [dataset](DATASET_PRUEBAS_INSTITUCIONAL.md).

## 2. Permisos que no cambiaron

- Solo el **Abogado** inicia la verificación y registra observaciones. El Analista verifica requisitos.
- La Secretaría no verifica, no observa y no emite. Solo carga lo que tramita.
- La Dirección solo abre los documentos que le corresponden.
- Nadie, tampoco el Administrador, lee un mensaje ajeno.

## 3. Migraciones

`mensajeria.0001_inicial`, `notificaciones.0003_tipo_y_atencion_de_avisos` y `notificaciones.0004_avisos_de_mensajes`. Solo añaden una tabla y columnas. Aplicadas en `:8000`.

`limpiar_datos_prueba` consulta la tabla de mensajes: hay que **migrar antes de limpiar**.

## 4. Pruebas automáticas

| Suite | Resultado |
|---|---|
| Backend, SQLite | 1455 correctas, 26 omitidas |
| Backend, PostgreSQL 16 | 1393 correctas, 25 omitidas, **12 fallos que ya existían en `develop`**: 8 buscan índices por la vía de SQLite y 4 necesitan la raíz del repositorio montada |
| Frontend | 902 correctas; lint, tipos y build en verde |
| OpenAPI | 0 errores |

## 5. Pruebas en `http://localhost:8000`

| Verificación | Resultado |
|---|---|
| 26 cuentas: contraseña, registro del 2FA, nombre, rol y bandeja | 26/26 |
| Expedientes visibles por cuenta | Los de su ámbito y ninguno más |
| 33 documentos × 26 cuentas: permitido con SHA-256 correcto, o 403/404 | Sin excepciones; sin sesión, 401 |
| Secretaría: carga, rechazo de un archivo que no es PDF, otra carrera (404), lo que tramita la Dirección (403) | Correcto |
| Trámite completo: carga → envío → verificación → observación → corrección por la Secretaría → informe | Correcto; cada tarea aparece y se cierra en la cuenta que toca |
| Mensajes Secretaría ↔ estudiante, Abogado → Analista y Analista → Decano: enviar, recibir, leer y responder | Correcto |
| Un tercero (otra Secretaría, Administrador, Dirección) intenta leer, responder o marcar | 404 en todos |
| Mensajes y estado del trámite en una sesión nueva con 2FA | Persisten |
| Avisos abiertos repetidos en las 26 cuentas | Ninguno |
| Código de recuperación y enlace de restablecimiento del 2FA | Correctos; el enlace no se reutiliza (400) |
| Navegador: aviso → corrección, aviso → mensaje, expediente → mensaje, visor de PDF con cuatro roles | Correcto, sin errores de consola |
| Móvil (390 px): bandeja, notificaciones, mensajes y expediente | Sin desborde horizontal |

Después se regeneró el dataset: no quedan mensajes, documentos ni 2FA de las pruebas.

La prueba detectó que el dataset registraba una observación a nombre del Analista, algo que la API no permite. Ahora la registra el Abogado.

## 6. Respaldo

Base de datos y archivos anteriores, fuera del repositorio, en `~/Respaldos/sgt-siaaf/2026-12-12_pre-demo-integral/`. Se restauró en contenedores desechables y sobre esa copia se ensayó toda la operación. Las imágenes anteriores conservan la etiqueta `pre-demo-integral`.

## 7. Limitaciones

- Se admiten 10 cargas de documentos por hora y usuario, y 5 ingresos por minuto.
- Los filtros de la bandeja actúan sobre la página visible, no sobre todos los expedientes.
- Los avisos se actualizan cada 30 segundos y tras cada operación; no hay envío inmediato desde el servidor.
- Los mensajes no admiten adjuntos ni se pueden borrar.

## 8. Commits

Modalidad: implementación centralizada (DK-010; RG-001). Autor Git: responsable de la tarea; committer: R0yalCode.

| Tarea | Responsable | Commit |
|---|---|---|
| DI-1 Lectura de los PDF | JuanCalopinoo | `df06321` |
| DI-2 Tareas y avisos | JJOC3S | `8bbcc06` |
| DI-3 Mensajería, servidor | Dan1el17 | `4f65759` |
| DI-4 Secretaría, servidor | 7777-C | `ce8cc26` |
| DI-5 Visor de documentos | JJOC3S | `fc19ac0` |
| DI-6 Pantalla de notificaciones | 7777-C | `cf4dff2` |
| DI-7 Pantalla de mensajería | JuanCalopinoo | `cd99c91` |
| DI-8 Pantalla de la Secretaría | R0yalCode | `9c91f55` |
| DI-9 Dataset | Dan1el17 | `363c924` |
| DI-10 Despliegue, verificación y documentación | R0yalCode | commit de este documento |
