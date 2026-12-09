/**
 * Adaptador de `pdfjs-dist` (Mozilla, Apache-2.0) para el motor de
 * previsualización. Solo se importa de forma diferida desde `motorPdf.ts`.
 *
 * Seguridad: pdf.js 6 no evalúa código del PDF; además se desactivan los
 * formularios XFA y cualquier descarga del worker (`useWorkerFetch: false`).
 * El worker se sirve desde el propio sitio y los datos son el archivo local
 * en memoria: nada sale del navegador.
 */
import {
  GlobalWorkerOptions,
  getDocument,
  type PDFDocumentProxy,
  type RenderTask,
} from 'pdfjs-dist'
// Vite empaqueta el worker como un recurso .js propio del sitio: servido con
// MIME de JavaScript (un .mjs llega como application/octet-stream con el
// mime.types de nginx 1.24 y el navegador rechaza el worker de módulo).
import PdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?worker'
import type { AdaptadorPdf, DocumentoPdf } from './motorPdf'

let puerto: Worker | null = null

/** Un único worker, creado al abrir la primera vista previa y reutilizado. */
function asegurarWorker(): void {
  if (!puerto) {
    puerto = new PdfWorker()
    GlobalWorkerOptions.workerPort = puerto
  }
}

function envolver(pdf: PDFDocumentProxy, destruirTarea: () => Promise<void>): DocumentoPdf {
  return {
    numPaginas: pdf.numPages,
    async tamanioPagina(numero) {
      const pagina = await pdf.getPage(numero)
      const vista = pagina.getViewport({ scale: 1 })
      return { ancho: vista.width, alto: vista.height }
    },
    async renderizarPagina(numero, canvas, escala, signal) {
      const pagina = await pdf.getPage(numero)
      const vista = pagina.getViewport({ scale: escala })
      // Nitidez en pantallas de alta densidad sin cambiar el tamaño visible.
      const densidad = Math.min(globalThis.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(vista.width * densidad)
      canvas.height = Math.floor(vista.height * densidad)
      canvas.style.width = `${Math.floor(vista.width)}px`
      canvas.style.height = `${Math.floor(vista.height)}px`
      const tarea: RenderTask = pagina.render({
        canvas,
        viewport: vista,
        transform: densidad === 1 ? undefined : [densidad, 0, 0, densidad, 0, 0],
      })
      const cancelar = () => tarea.cancel()
      signal?.addEventListener('abort', cancelar)
      try {
        await tarea.promise
      } finally {
        signal?.removeEventListener('abort', cancelar)
      }
    },
    destruir: destruirTarea,
  }
}

export const adaptadorPdfjs: AdaptadorPdf = {
  async abrir(datos) {
    asegurarWorker()
    const tarea = getDocument({
      data: datos,
      enableXfa: false,
      useWorkerFetch: false,
      disableRange: true,
      disableAutoFetch: true,
      disableStream: true,
    })
    const pdf = await tarea.promise
    return envolver(pdf, () => tarea.destroy())
  },
}
