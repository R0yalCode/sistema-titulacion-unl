import { describe, expect, it } from 'vitest'
import { ACCESORIOS, buscarAccesorio } from './accesorios'

// Recursos gráficos tal como se versionan (texto del SVG).
const svgs = import.meta.glob('../assets/accesorios/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>

describe('catálogo de accesorios', () => {
  it('tiene exactamente diez accesorios, con los identificadores del backend', () => {
    expect(ACCESORIOS.map((accesorio) => accesorio.id)).toEqual([
      'graduacion',
      'navidad',
      'halloween',
      'cupido',
      'cumpleanos',
      'anio_nuevo',
      'corona',
      'academico',
      'san_patricio',
      'divertido',
    ])
  })

  it('cada accesorio tiene su SVG local, sin fondo ni contenido activo', () => {
    expect(Object.keys(svgs)).toHaveLength(10)
    for (const accesorio of ACCESORIOS) {
      const texto = svgs[`../assets/accesorios/${accesorio.id}.svg`]
      expect(texto, accesorio.id).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox=/)
      expect(texto, accesorio.id).not.toMatch(/<script|on\w+=|href=|<foreignObject|<image|<rect[^>]*width="120"[^>]*height="\d+"/i)
    }
  })

  it('las posiciones son relativas al lado del avatar (sirven para cualquier tamaño)', () => {
    for (const { posicion, id } of ACCESORIOS) {
      expect(posicion.width, id).toBeGreaterThan(40)
      expect(posicion.left + posicion.width, id).toBeLessThanOrEqual(100)
      expect(posicion.top, id).toBeLessThan(0)
    }
  })

  it('buscarAccesorio: null o desconocido = sin accesorio', () => {
    expect(buscarAccesorio('corona')?.nombre).toBe('Corona')
    expect(buscarAccesorio(null)).toBeNull()
    expect(buscarAccesorio('inexistente')).toBeNull()
  })
})
