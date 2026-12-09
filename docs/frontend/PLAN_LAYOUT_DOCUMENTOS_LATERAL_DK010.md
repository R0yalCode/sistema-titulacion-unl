# Plan de distribución lateral de la carga y revisión de documentos (DK-010 centralizada)

**Rama:** `feat/layout-documentos-lateral`, desde `develop` `e6e37c4`; worktree `../sgt-siaaf-layout-documentos`\
**Modalidad:** implementación centralizada (DK-010), con la autorización general de RG-001\
**Reparto aprobado por el responsable (R0yalCode):** 2026-12-09 (propuesto por él mismo en la solicitud)\
**Bitácora:** `SIAAF-KNOWLEDGE/09-SESSION-LOGS/2026/2026-12-09-layout-documentos-lateral.md`

## 1. Objetivo

Mejorar la carga y previsualización de documentos en V-05 (petición), V-04 (subsanación) y V-08 (declaratoria):

1. Carga a la izquierda y vista previa a la derecha, con el aviso institucional y la casilla inmediatamente debajo del visor.
2. Una confirmación antes de quitar un archivo seleccionado, conservando la trituradora.
3. Una sola columna en anchos estrechos, sin desplazamiento horizontal.

No se modifica el backend, la base de datos, las migraciones ni los documentos enviados. No existe ni se añade eliminación de documentos enviados (O1–O8 intactas).

## 2. Reparto (RG-001 §11)

| Tarea | Responsable (autor Git) | Archivos principales | Commit |
|---|---|---|---|
| L1 Dos columnas y V-05 | JJOC3S | `FileUpload.*`, `PdfPreview.module.css`, `Modal` (tamaño `xl`), `CargarDocumentoDialog.tsx` | `62a424f` |
| L2 Confirmación al quitar | 7777-C | `FileUpload.tsx`, `ConfirmDialog.*`, `Modal.tsx` (pila de diálogos) | `e213495` |
| L3 Integración en V-04 | Dan1el17 | `ChecklistSection.*` | `872efa0` |
| L4 V-08, accesibilidad y responsive | JuanCalopinoo | `ResolucionesSection.*`, `FileUpload.*`, `PdfPreview.module.css` | `d88fb1a` |
| L5 Integración final, verificación y documentación | R0yalCode | ajustes de integración (`FileUpload.*`, `PdfPreview.*`), este plan, la bitácora y `CURRENT_STATE.md` | commit de este plan |

Committer de todos los commits: R0yalCode. El autor Git identifica al integrante responsable de la tarea; la ejecución material corresponde a la herramienta de asistencia, que no figura como autor, committer ni coautor.

**Equilibrio de commits** desde RG-001 (sin merges, por autor): antes R0yalCode 5, Dan1el17 5, JuanCalopinoo 5, 7777-C 4, JJOC3S 4; tras el ciclo, 6/6/6/5/5. Diferencia máxima: 1. Siguiente ciclo: priorizar a 7777-C y JJOC3S.

## 3. Funcionamiento

**Disposición.** `FileUpload` con `requireReview` es un contenedor de consulta (`container-type: inline-size`). A partir de 46rem de ancho del contenedor hay dos columnas (`minmax(15rem, 2fr)` / `minmax(0, 3fr)`); por debajo, una sola. Depende del contenedor y no de la ventana, para servir igual en los modales (V-05 y V-08, tamaño `xl` de 1120 px) y en la tarjeta del expediente (V-04).

- **Columna izquierda:** etiqueta, ayuda, zona de arrastre, tarjeta del archivo (progreso, «Quitar archivo», «Reintentar»), trituradora y error. En V-08 también el número de memorando (`children` de `FileUpload`).
- **Columna derecha** (grupo «Vista previa del documento»):
  - sin archivo, un estado vacío («Todavía no ha seleccionado un documento»), sin vista previa ficticia;
  - con un PDF válido, el visor (páginas, zoom, «Ajustar al ancho», cierre);
  - debajo, el aviso «IMPORTANTE: …» y la casilla.
- **Aviso y casilla:** siempre visibles. En dos columnas quedan anclados al pie del área visible (`position: sticky`) mientras se revisa y, al final, justo bajo el visor. En una columna siguen el flujo normal bajo el visor, porque anclados taparían el documento en un teléfono.
- **Confirmación:** empieza sin marcar y deshabilitada, con su motivo. Se habilita solo con la vista previa correcta del archivo exacto. Se reinicia al cambiar, quitar o sustituir el archivo, y queda bloqueada si el visor falla. `puedeEnviarseDocumento` y las comprobaciones en cada función de envío no cambian.
- **Quitar archivo:** abre «¿Desea quitar este archivo?» (`alertdialog`):
  - Los botones están abajo a la derecha: «No, conservar archivo» (gris neutro, con el foco inicial) y, a su derecha, «Sí, quitar archivo» (rojo).
  - Escape y «No» conservan el archivo y devuelven el foco a «Quitar archivo».
  - «Sí» ejecuta la trituradora; al terminar, el archivo sale del formulario, el visor se desmonta y libera el documento (`destruir`), la revisión se anula y el foco vuelve a «Seleccionar archivo».
- **Diálogos anidados:** `Modal` mantiene una pila. Solo el diálogo superior atiende Escape y retiene el foco, de modo que Escape en la confirmación no cierra el modal de carga.
- **Ajuste al ancho:** puede bajar del 50 % (hasta el 25 %) solo en contenedores muy estrechos, para que la página no desborde. El zoom manual sigue entre el 50 % y el 300 %.
- **Accesibilidad:**
  - una región `aria-live` anuncia cuándo la vista previa está lista para confirmar;
  - en pantallas táctiles, los controles del visor miden al menos 44 × 44 px;
  - `prefers-reduced-motion` lo cubre la regla global y la trituradora termina al instante.

## 4. Verificación

- `npm run lint`, `npm run typecheck` y `npm run build`: en verde.
- `npm run test`: 812/812 (dos ejecuciones).
  - `router.errores.test.tsx` («un 403 de la API…») falla de forma intermitente por tiempo cuando la máquina está cargada. También falla en `develop` `e6e37c4` sin cambios: es preexistente y no se modificó.
  - Con la máquina libre pasa siempre.
- **Navegador real** (Chrome headless por CDP) sobre un arnés Vite no versionado (`frontend/coverage/`, ignorado), con los componentes reales, pdf.js real y el PDF de prueba de tres páginas, en 1440×900, 1280×720, 820×1180 y 390×844, para V-05, V-04 y V-08:
  - dos columnas en escritorio y portátil, una en tableta y teléfono;
  - sin desplazamiento horizontal en la página, el diálogo ni el lienzo;
  - aviso inmediatamente tras el visor y, en dos columnas, aviso y casilla dentro del área visible;
  - diálogo de quitar con los botones en orden y colores correctos;
  - Escape y «No» conservan el archivo y la confirmación; «Sí» muestra la trituradora y deja el estado vacío, la casilla sin marcar y deshabilitada, y el envío bloqueado;
  - con movimiento reducido, el archivo se retira al instante;
  - consola sin errores.
