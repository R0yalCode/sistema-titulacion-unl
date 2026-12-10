# Prototipo — Carga de documentos (dos estados conectados)

Artefacto del APE 07 (paso 3 del enunciado). **Es un prototipo de diseño, no una captura del sistema**: usa datos de ejemplo y lo indica en pantalla («Prototipo APE 07 · datos de ejemplo»). Las capturas reales de la implementación están en `../evidencias/`.

## Estados y conexión

| Estado | Contenido | Cómo se llega |
|---|---|---|
| **A. Listado de peticiones** | Portal del estudiante → «Documentos»: aviso informativo, tarjeta «Requisitos y peticiones» con un elemento por requisito, estado (`StatusBadge`), responsable y acciones | `prototipo.html` |
| **B. Diálogo «Cargar documento» con error** | Etiqueta y pista del campo, zona de arrastre, tarjeta del archivo con el error «El archivo debe pesar como máximo 10 MB.» asociado al campo; «Cargar documento» deshabilitado | «Cargar documento» en A (`prototipo.html?estado=carga`) |

Escape, «Cancelar» o «×» devuelven del estado B al A.

## Exportaciones

| Archivo | Vista |
|---|---|
| `prototipo_escritorio_listado.png` | Estado A, escritorio 1440 × 900 |
| `prototipo_escritorio_carga_error.png` | Estado B, escritorio 1440 × 900 (diálogo centrado) |
| `prototipo_movil_listado.png` | Estado A, móvil 390 × 844 (barra lateral oculta, tarjetas, acciones a todo el ancho) |
| `prototipo_movil_carga_error.png` | Estado B, móvil 390 × 844 (hoja inferior) |
| `prototipo_flujo.png` | Tablero con los dos estados conectados en escritorio y móvil |

## Justificación de los componentes

| Decisión | Motivo |
|---|---|
| Lista adaptable (`DataList`) en lugar de una tabla | Cada requisito tiene texto largo y hasta tres acciones; en móvil la fila se convierte en tarjeta sin desplazamiento horizontal |
| Estado con texto e icono además del color | WCAG 1.4.1: «Observado» se distingue también por el icono y por la franja lateral |
| Diálogo modal para la carga | La carga es una tarea breve ligada a un requisito; el diálogo mantiene el contexto del listado y retiene el foco |
| Hoja inferior en móvil | Deja los botones al alcance del pulgar y aprovecha todo el ancho |
| Error dentro de la tarjeta del archivo | El mensaje queda junto al archivo que lo causa, en texto y con `role="alert"` |
| Botón de envío deshabilitado con un archivo inválido | Prevención de errores: un archivo inválido nunca se envía |

## Identidad visual

Escrito desde cero con los valores de `frontend/src/styles/tokens.css` (azul marino `#13294b`, azul de interacción `#004c7b`, dorado `#c8a333` solo sobre azul marino, tríada de estados) y la fuente Inter autoalojada del proyecto. No reutiliza HTML, CSS ni JavaScript de los prototipos A/B.

## Regenerar

```bash
cd docs/ape-07/prototipo
google-chrome --headless=new --hide-scrollbars --window-size=1440,900 --screenshot=prototipo_escritorio_listado.png "file://$PWD/prototipo.html"
google-chrome --headless=new --hide-scrollbars --window-size=1440,900 --screenshot=prototipo_escritorio_carga_error.png "file://$PWD/prototipo.html?estado=carga"
google-chrome --headless=new --hide-scrollbars --force-device-scale-factor=2 --window-size=390,844 --screenshot=prototipo_movil_listado.png "file://$PWD/prototipo.html"
google-chrome --headless=new --hide-scrollbars --force-device-scale-factor=2 --window-size=390,844 --screenshot=prototipo_movil_carga_error.png "file://$PWD/prototipo.html?estado=carga"
python3 componer_tablero.py
```
