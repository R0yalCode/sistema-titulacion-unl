# Plan de previsualización y confirmación de documentos antes del envío (DK-010 centralizada)

**Rama:** `feat/previsualizacion-documentos`, apilada sobre `feat/microanimaciones-archivos` (`6653360`) por decisión del responsable; worktree `../sgt-siaaf-previsualizacion`\
**Modalidad:** implementación centralizada (DK-010), con la autorización general de RG-001\
**Reparto y dependencia aprobados por el responsable (R0yalCode):** 2026-12-08\
**Bitácora:** `SIAAF-KNOWLEDGE/09-SESSION-LOGS/2026/2026-12-09-previsualizacion-documentos.md`

## 1. Objetivo y decisiones

Evitar que se envíe un documento equivocado: el usuario revisa el PDF **local** antes de enviarlo y confirma expresamente que es el correcto.

- **Descartado** (2026-12-08): el borrado y el retiro lógico de documentos ya enviados. No hay endpoint DELETE, ni migración, ni cambios de permisos. Se conservan las microanimaciones, el progreso real y la trituradora para quitar un archivo antes de enviarlo.
- **Rama apilada** sobre `feat/microanimaciones-archivos`: la previsualización modifica el mismo `FileUpload` y los mismos formularios. Orden de integración: primero microanimaciones, después esta rama.
- **Dependencia autorizada:** `pdfjs-dist` 6.5.438 (Mozilla, Apache-2.0), versión exacta. El visor nativo del navegador no permite navegación ni zoom propios, no informa del número de páginas ni detecta PDF dañados o protegidos, y no funciona en Android.

## 2. Reparto (RG-001 §11)

| Tarea | Responsable (autor Git) | Archivos principales | Commit |
|---|---|---|---|
| P1 Motor de PDF local | Dan1el17 | `lib/pdf/motorPdf.ts`, `lib/pdf/adaptadorPdfjs.ts`, `lib/pdf/__fixtures__/`, `package.json` | `389e183` |
| P2 Visor | JuanCalopinoo | `components/ui/PdfPreview.*` | `8cb906d` |
| P3 Aviso y confirmación | JuanCalopinoo | `components/ui/ConfirmacionRevision.*`, `lib/revisionDocumento.ts` | `26fa34d` |
| P4 Integración en V-05, V-04 y V-08 | Dan1el17 | `FileUpload.*`, los tres formularios, `test/setup.ts`, `test/revision.ts`, worker en `adaptadorPdfjs.ts` | `0ba0805` |
| P5 Plan, bitácora y estado | R0yalCode | este plan, la bitácora y `00-CORE/CURRENT_STATE.md` | commit de este plan |

Committer de todos los commits: R0yalCode. El autor Git identifica al integrante responsable; la ejecución material corresponde a la herramienta de asistencia, que no figura como autor, committer ni coautor.

**Equilibrio de commits** desde RG-001 (sin merges, por autor, contando la rama apilada): antes 4/4/4/3/3 (R0yalCode, 7777-C, JJOC3S, Dan1el17, JuanCalopinoo); tras el ciclo, R0yalCode 5, Dan1el17 5, JuanCalopinoo 5, 7777-C 4 y JJOC3S 4. Diferencia máxima: 1.

## 3. Funcionamiento

1. Al elegir un PDF válido (se mantiene la validación de tipo, cabecera y tamaño de `lib/files`, hasta 10 MB) se abre la **vista previa local**: nombre del archivo, «Página X de N», anterior y siguiente, zoom del 50 % al 300 %, «Ajustar al ancho» y «Cerrar vista previa» (se reabre con «Ver vista previa»).
2. Se muestra el aviso: «IMPORTANTE: Antes de enviar, revise cuidadosamente el documento seleccionado y compruebe que corresponde al trámite que está realizando. Una vez enviado, el documento no podrá retirarse ni sustituirse mediante esta operación».
3. La casilla «He revisado el documento y confirmo que es el correcto» empieza sin marcar y solo se habilita cuando la vista previa se generó correctamente.
4. La confirmación queda **ligada al objeto `File` concreto**. Elegir otro archivo (aunque se llame igual), quitarlo o que el visor falle la anula. El botón de envío está deshabilitado sin ella y la función de envío vuelve a comprobarla (`puedeEnviarseDocumento`).
5. **V-04 (subsanación):** elegir el archivo ya no lo envía; hay un botón «Enviar subsanación» explícito.
6. **PDF dañado o protegido:** mensaje claro en el visor, casilla bloqueada con su motivo y la opción de elegir otro archivo. Nunca se da por revisado.

**Seguridad y privacidad.** El documento se lee en memoria en el navegador: no se sube para la vista previa ni se usan servicios externos. pdf.js 6 no evalúa código del PDF; además se desactivan XFA y las descargas del worker. El documento se libera (`destruir`) al cambiar o cerrar el archivo, y no se crean copias ni URL de objeto. La biblioteca se carga bajo demanda: el bundle principal no cambia.

**Accesibilidad y diseño.** Región con nombre, barra de herramientas y región de documento enfocable con atajos (←/→, RePág/AvPág, Inicio/Fin, +, −, 0). Canvas con texto alternativo «Página X de N de <archivo>» y cambio de página anunciado. Casilla con motivo de bloqueo por `aria-describedby`. Tokens del sistema, diseño responsive (≤480 px) y `prefers-reduced-motion`.

## 4. Verificación

| Comprobación | Resultado |
|---|---|
| Lint, typecheck y build | Sin errores; pdf.js en chunks diferidos (adaptador 444 kB, worker 1,18 MB) |
| Suite completa | 798/798 en tres ejecuciones consecutivas (antes, 762) |
| pdf.js real en Node (`motorPdf.pdfjs.test.ts`) | 1 página A4, 3 páginas, protegido → «protegido», dañado → «danado» |
| Chrome headless contra nginx de `:8000` (sin sesión ni subidas) | Worker servido como `application/javascript`; 3 páginas; página 2 dibujada en canvas con contenido; protegido y dañado detectados; sin errores de consola |
| Visor (`PdfPreview.test.tsx`, 10) | Páginas, navegación, teclado, zoom y ajuste, errores, liberación, axe |
| Confirmación (`ConfirmacionRevision` y `revisionDocumento`, 9) | Aviso completo, casilla sin marcar, bloqueo y motivo, vínculo al `File` |
| `FileUpload` (5 nuevas) | Vista previa y aviso, cambio de archivo desmarca, PDF protegido bloquea, cerrar/reabrir y quitar, bloqueo durante la subida |
| Formularios | V-05: sin confirmación no se envía, al cambiar de archivo se exige confirmar de nuevo, envío correcto tras confirmar. V-04: sin envío al elegir. Pruebas existentes de V-05, V-04 y V-08 adaptadas a la confirmación |

**Incidencia corregida en P4:** con `?url`, el worker salía como `.mjs` y nginx 1.24 lo servía como `application/octet-stream`, por lo que el navegador lo rechazaba. Ahora se empaqueta con `?worker` (`.js`). No se modificó `nginx.conf`, que el contenedor monta desde la carpeta principal.

**Limitaciones:** las fuentes estándar no incrustadas y los mapas CMap (textos CJK) no se descargan, por privacidad y para no depender de recursos externos; esos PDF pueden verse con fuentes sustitutas. La revisión visual completa de los tres formularios requiere sesión en `:8000` y queda para el responsable. Subir un documento allí crea datos reales.
