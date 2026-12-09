import { describe, expect, it } from 'vitest'
import { areaRecorte, formatoPorFirma, limitarDesplazamiento, validarFotografia } from './fotoPerfil'

const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const WEBP = [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]

function archivo(bytes: number[], tipo: string, nombre = 'foto') {
  return new File([new Uint8Array(bytes)], nombre, { type: tipo })
}

describe('validarFotografia', () => {
  it.each([
    ['JPEG', JPEG, 'image/jpeg'],
    ['PNG', PNG, 'image/png'],
    ['WebP', WEBP, 'image/webp'],
  ])('acepta %s con firma y tipo coherentes', async (_nombre, bytes, tipo) => {
    expect(await validarFotografia(archivo(bytes, tipo))).toEqual({ valida: true })
  })

  it('rechaza SVG, ejecutables y otros tipos', async () => {
    expect(await validarFotografia(archivo([0x3c, 0x73, 0x76, 0x67], 'image/svg+xml', 'x.svg'))).toMatchObject({ valida: false })
    expect(await validarFotografia(archivo([0x4d, 0x5a], 'application/x-msdownload', 'x.exe'))).toMatchObject({ valida: false })
    expect(await validarFotografia(archivo([0x47, 0x49, 0x46], 'image/gif'))).toMatchObject({ valida: false })
  })

  it('rechaza extensión o MIME falsos (firma distinta del tipo declarado)', async () => {
    expect(await validarFotografia(archivo(PNG, 'image/jpeg', 'falsa.jpg'))).toEqual({
      valida: false,
      mensaje: 'El tipo del archivo no coincide con su contenido.',
    })
    expect(await validarFotografia(archivo([0x4d, 0x5a, 0, 0], 'image/png', 'virus.png'))).toMatchObject({ valida: false })
  })

  it('rechaza archivos vacíos y mayores de 5 MB', async () => {
    expect(await validarFotografia(archivo([], 'image/png'))).toEqual({ valida: false, mensaje: 'El archivo está vacío.' })
    const grande = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'g.png', { type: 'image/png' })
    expect(await validarFotografia(grande)).toEqual({ valida: false, mensaje: 'La fotografía supera el tamaño máximo de 5 MB.' })
  })

  it('formatoPorFirma reconoce solo las tres firmas permitidas', () => {
    expect(formatoPorFirma(new Uint8Array(JPEG))).toBe('image/jpeg')
    expect(formatoPorFirma(new Uint8Array(PNG))).toBe('image/png')
    expect(formatoPorFirma(new Uint8Array(WEBP))).toBe('image/webp')
    expect(formatoPorFirma(new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toBeNull()
  })
})

describe('geometría del recorte', () => {
  const imagen = { ancho: 1000, alto: 500 }

  it('a zoom 1 toma el cuadrado central del lado menor', () => {
    expect(areaRecorte(imagen, 250, 1, { x: 0, y: 0 })).toEqual({ x: 250, y: 0, lado: 500 })
  })

  it('el desplazamiento se limita para que la imagen cubra siempre el visor', () => {
    expect(limitarDesplazamiento(imagen, 250, 1, { x: 999, y: 50 })).toEqual({ x: 125, y: 0 })
    expect(areaRecorte(imagen, 250, 1, { x: 999, y: 0 })).toEqual({ x: 0, y: 0, lado: 500 })
  })
})
