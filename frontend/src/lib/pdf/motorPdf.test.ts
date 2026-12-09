import { describe, expect, it, vi } from 'vitest'
import {
  ErrorPrevisualizacionPdf,
  abrirPdfLocal,
  clasificarErrorPdf,
  type AdaptadorPdf,
  type DocumentoPdf,
} from './motorPdf'

function errorConNombre(nombre: string): Error {
  const error = new Error(nombre)
  error.name = nombre
  return error
}

function documentoFalso(numPaginas: number): DocumentoPdf {
  return {
    numPaginas,
    tamanioPagina: vi.fn(async () => ({ ancho: 595, alto: 842 })),
    renderizarPagina: vi.fn(async () => undefined),
    destruir: vi.fn(async () => undefined),
  }
}

describe('clasificarErrorPdf', () => {
  it('distingue PDF protegido, dañado e ilegible por el nombre del error', () => {
    expect(clasificarErrorPdf(errorConNombre('PasswordException')).codigo).toBe('protegido')
    expect(clasificarErrorPdf(errorConNombre('InvalidPDFException')).codigo).toBe('danado')
    expect(clasificarErrorPdf(errorConNombre('FormatError')).codigo).toBe('danado')
    expect(clasificarErrorPdf(new Error('otro')).codigo).toBe('ilegible')
    expect(clasificarErrorPdf('no es un error').codigo).toBe('ilegible')
  })

  it('cada código tiene un mensaje claro para el usuario', () => {
    expect(new ErrorPrevisualizacionPdf('protegido').message).toMatch(/protegido con contraseña/)
    expect(new ErrorPrevisualizacionPdf('danado').message).toMatch(/dañado/)
  })
})

describe('abrirPdfLocal', () => {
  it('lee el archivo local en memoria y lo entrega al adaptador, sin red', async () => {
    const fetchEspia = vi.spyOn(globalThis, 'fetch')
    const abrir = vi.fn(async (datos: Uint8Array) => {
      expect(Array.from(datos.slice(0, 5))).toEqual([0x25, 0x50, 0x44, 0x46, 0x2d])
      return documentoFalso(3)
    })
    const archivo = new File(['%PDF-1.7 contenido'], 'acta.pdf', { type: 'application/pdf' })

    const documento = await abrirPdfLocal(archivo, async () => ({ abrir }))

    expect(documento.numPaginas).toBe(3)
    expect(abrir).toHaveBeenCalledOnce()
    expect(fetchEspia).not.toHaveBeenCalled()
    fetchEspia.mockRestore()
  })

  it('traduce los errores de la biblioteca a ErrorPrevisualizacionPdf', async () => {
    const adaptador: AdaptadorPdf = {
      abrir: async () => Promise.reject(errorConNombre('PasswordException')),
    }
    await expect(abrirPdfLocal(new Blob(['x']), async () => adaptador)).rejects.toMatchObject({
      codigo: 'protegido',
    })
  })

  it('un documento sin páginas se considera dañado y se libera', async () => {
    const vacio = documentoFalso(0)
    await expect(
      abrirPdfLocal(new Blob(['x']), async () => ({ abrir: async () => vacio })),
    ).rejects.toMatchObject({
      codigo: 'danado',
    })
    expect(vacio.destruir).toHaveBeenCalledOnce()
  })

  it('si no se puede cargar la biblioteca, el PDF no se da por revisable', async () => {
    await expect(
      abrirPdfLocal(new Blob(['x']), async () => Promise.reject(new Error('chunk no disponible'))),
    ).rejects.toMatchObject({ codigo: 'ilegible' })
  })
})
