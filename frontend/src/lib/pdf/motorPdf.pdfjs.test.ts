// @vitest-environment node
/// <reference types="node" />
/**
 * Comprobación con el pdf.js real (build legacy para Node) sobre PDF de
 * prueba generados con reportlab/pypdf: número de páginas, tamaño A4 y
 * clasificación de los PDF dañados y protegidos. El dibujo en canvas solo
 * existe en el navegador y se cubre con el visor (PdfPreview).
 */
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { describe, expect, it } from 'vitest'
import { abrirPdfLocal, type AdaptadorPdf } from './motorPdf'

const adaptadorNode: AdaptadorPdf = {
  async abrir(datos) {
    const tarea = getDocument({
      data: datos,
      enableXfa: false,
      useWorkerFetch: false,
      verbosity: 0,
    })
    const pdf = await tarea.promise
    return {
      numPaginas: pdf.numPages,
      async tamanioPagina(numero) {
        const vista = (await pdf.getPage(numero)).getViewport({ scale: 1 })
        return { ancho: vista.width, alto: vista.height }
      },
      async renderizarPagina() {
        throw new Error('Sin canvas en Node')
      },
      destruir: () => tarea.destroy(),
    }
  },
}

async function fixture(nombre: string): Promise<Blob> {
  const ruta = fileURLToPath(new URL(`./__fixtures__/${nombre}`, import.meta.url))
  return new Blob([await readFile(ruta)], { type: 'application/pdf' })
}

describe('motor de PDF con pdf.js real', () => {
  it('PDF de una página', async () => {
    const documento = await abrirPdfLocal(
      await fixture('una-pagina.pdf'),
      async () => adaptadorNode,
    )
    expect(documento.numPaginas).toBe(1)
    const tamanio = await documento.tamanioPagina(1)
    expect(Math.round(tamanio.ancho)).toBe(595)
    expect(Math.round(tamanio.alto)).toBe(842)
    await documento.destruir()
  })

  it('PDF de varias páginas', async () => {
    const documento = await abrirPdfLocal(
      await fixture('tres-paginas.pdf'),
      async () => adaptadorNode,
    )
    expect(documento.numPaginas).toBe(3)
    await documento.destruir()
  })

  it('PDF protegido con contraseña', async () => {
    await expect(
      abrirPdfLocal(await fixture('protegido.pdf'), async () => adaptadorNode),
    ).rejects.toMatchObject({
      codigo: 'protegido',
    })
  })

  it('PDF dañado', async () => {
    await expect(
      abrirPdfLocal(await fixture('danado.pdf'), async () => adaptadorNode),
    ).rejects.toMatchObject({
      codigo: 'danado',
    })
  })
})
