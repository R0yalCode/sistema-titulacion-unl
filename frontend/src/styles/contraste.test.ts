/**
 * Verificación automática de contraste WCAG 2.2 AA de los tokens (RF-1).
 *
 * Lee tokens.css, siaaf-modern.css (portal ADMIN) y a11y.css (modos de
 * accesibilidad), resuelve las referencias var() y compone los colores
 * translúcidos sobre su fondo real antes de calcular la razón de contraste
 * (luminancia relativa de WCAG 2.x).
 *
 * Umbrales: texto ≥ 4,5:1 (SC 1.4.3); bordes, anillos de foco, acentos e
 * indicadores no textuales ≥ 3:1 (SC 1.4.11). Una herramienta automática no
 * sustituye la revisión visual: estas pruebas fijan los pares del sistema de
 * diseño para que un cambio de token no rebaje el contraste sin avisar.
 */
import { describe, expect, it } from 'vitest'
import a11yCss from './a11y.css?raw'
import modernCss from './siaaf-modern.css?raw'
import tokensCss from './tokens.css?raw'

type Rgba = { r: number; g: number; b: number; a: number }
type Tokens = Record<string, string>

const TEXTO = 4.5
const NO_TEXTO = 3

function sinComentarios(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

/** Propiedades personalizadas del primer bloque cuyo selector contiene `selector`. */
function bloque(css: string, selector: string): Tokens {
  const limpio = sinComentarios(css)
  const inicio = limpio.indexOf(selector)
  if (inicio < 0) {
    throw new Error(`No se encontró el bloque ${selector}`)
  }
  const apertura = limpio.indexOf('{', inicio)
  const cierre = limpio.indexOf('}', apertura)
  const cuerpo = limpio.slice(apertura + 1, cierre)
  const tokens: Tokens = {}
  for (const [, nombre, valor] of cuerpo.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    if (nombre && valor) {
      tokens[nombre] = valor.trim()
    }
  }
  return tokens
}

function resolver(tokens: Tokens, valor: string, profundidad = 0): string {
  if (profundidad > 20) {
    throw new Error(`Referencia circular en ${valor}`)
  }
  const nombre = /^var\(--([\w-]+)\)$/.exec(valor.trim())?.[1]
  if (!nombre) {
    return valor.trim()
  }
  const destino = tokens[nombre]
  if (destino === undefined) {
    throw new Error(`Token inexistente: --${nombre}`)
  }
  return resolver(tokens, destino, profundidad + 1)
}

function aRgba(valor: string): Rgba {
  const digitos = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(valor)?.[1]
  if (digitos) {
    const h = digitos.length === 3 ? [...digitos].map((c) => c + c).join('') : digitos
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
    }
  }
  const rgb = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?\s*\)$/i.exec(valor)
  if (rgb) {
    const [, r, g, b, a] = rgb
    return { r: Number(r), g: Number(g), b: Number(b), a: a === undefined ? 1 : Number(a) }
  }
  throw new Error(`Color no admitido: ${valor}`)
}

/** Compone un color (posiblemente translúcido) sobre un fondo opaco. */
function sobre(frente: Rgba, fondo: Rgba): Rgba {
  const a = frente.a
  return {
    r: frente.r * a + fondo.r * (1 - a),
    g: frente.g * a + fondo.g * (1 - a),
    b: frente.b * a + fondo.b * (1 - a),
    a: 1,
  }
}

function luminancia({ r, g, b }: Rgba): number {
  const canal = (v: number) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b)
}

export function razonContraste(a: Rgba, b: Rgba): number {
  const la = luminancia(a)
  const lb = luminancia(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Paleta resuelta de un modo: devuelve colores opacos ya compuestos. */
function paleta(tokens: Tokens) {
  const color = (nombre: string): Rgba => aRgba(resolver(tokens, `var(--${nombre})`))
  const fondoHielo = color('color-bg-ice')
  return {
    color,
    /** Un token, compuesto sobre el fondo indicado si es translúcido. */
    en(nombre: string, fondo: Rgba): Rgba {
      return sobre(color(nombre), fondo)
    },
    /** Superficie de vidrio tal como se ve sobre el fondo hielo de la aplicación. */
    vidrio: sobre(color('glass-surface'), fondoHielo),
    vidrioLectura: sobre(color('glass-surface-strong'), fondoHielo),
  }
}

const RAIZ = bloque(tokensCss, ':root')
const MODOS: Record<string, Tokens> = {
  general: RAIZ,
  'portal ADMIN (siaaf-modern)': { ...RAIZ, ...bloque(modernCss, "[data-visual='siaaf-modern']") },
  'alto contraste': { ...RAIZ, ...bloque(a11yCss, "html[data-a11y-color='alto-contraste']") },
  'fondo claro': { ...RAIZ, ...bloque(a11yCss, "html[data-a11y-color='fondo-claro']") },
}

const ESTADOS = ['success', 'warning', 'danger', 'info', 'neutral'] as const

type Par = { descripcion: string; frente: Rgba; fondo: Rgba; minimo: number }

function paresDelModo(tokens: Tokens): Par[] {
  const p = paleta(tokens)
  const c = p.color
  const superficies: Array<[string, Rgba]> = [
    ['superficie', c('color-surface')],
    ['fondo de página', c('color-bg-main')],
    ['fondo hielo', c('color-bg-ice')],
    ['superficie hundida', c('color-surface-sunken')],
    ['vidrio', p.vidrio],
  ]
  const pares: Par[] = []
  const par = (descripcion: string, frente: Rgba, fondo: Rgba, minimo: number) =>
    pares.push({ descripcion, frente, fondo, minimo })

  // Tríada de cada estado.
  for (const estado of ESTADOS) {
    const fondoSuave = c(`color-${estado}-bg-soft`)
    const fondoChip = c(`color-${estado}-bg`)
    const borde = c(`color-${estado}-border`)
    const texto = c(`color-${estado}-text`)
    par(`${estado}: texto sobre fondo suave (contenedor)`, texto, fondoSuave, TEXTO)
    par(`${estado}: texto sobre fondo de chip`, texto, fondoChip, TEXTO)
    par(`${estado}: borde frente a su fondo suave`, borde, fondoSuave, NO_TEXTO)
    par(`${estado}: borde frente a su fondo de chip`, borde, fondoChip, NO_TEXTO)
    for (const [nombre, superficie] of superficies) {
      par(`${estado}: borde sobre ${nombre}`, borde, superficie, NO_TEXTO)
    }
    par(`${estado}: acento sólido sobre superficie`, c(`color-${estado}-solid`), c('color-surface'), NO_TEXTO)
  }

  // Texto de la interfaz sobre cada superficie.
  for (const token of ['color-text-primary', 'color-text-strong', 'color-text-muted', 'color-text-secondary']) {
    for (const [nombre, superficie] of [...superficies, ['vidrio de lectura', p.vidrioLectura] as [string, Rgba]]) {
      par(`${token} sobre ${nombre}`, c(token), superficie, TEXTO)
    }
  }

  // Interacción.
  par('enlace/primario sobre superficie', c('color-primary'), c('color-surface'), TEXTO)
  par('enlace/primario sobre fondo de página', c('color-primary'), c('color-bg-main'), TEXTO)
  par('texto sobre botón primario', c('color-on-primary'), c('color-primary'), TEXTO)
  par('texto sobre botón primario (hover)', c('color-on-primary'), c('color-primary-hover'), TEXTO)
  par('texto sobre botón de peligro', c('color-text-inverse'), c('color-danger-solid'), TEXTO)
  par('texto de acento sobre superficie', c('color-accent-text'), c('color-surface'), TEXTO)
  for (const [nombre, superficie] of superficies) {
    par(`borde de control sobre ${nombre}`, c('color-border-control'), superficie, NO_TEXTO)
    par(`anillo de foco sobre ${nombre}`, c('focus-ring-color'), superficie, NO_TEXTO)
  }

  // Marca: sidebar, hero y cabeceras.
  const marcas: Array<[string, Rgba]> = [
    ['marca', c('color-brand')],
    ['marca intensa', c('color-brand-strong')],
  ]
  for (const [nombre, marca] of marcas) {
    const activo = p.en('overlay-on-brand-active', marca)
    const hover = p.en('overlay-on-brand-hover', marca)
    par(`texto sobre ${nombre}`, p.en('color-text-on-brand', marca), marca, TEXTO)
    par(`texto sobre ${nombre} en hover`, p.en('color-text-on-brand', hover), hover, TEXTO)
    par(`texto inverso sobre ${nombre} activa`, c('color-text-inverse'), activo, TEXTO)
    par(`etiqueta de grupo sobre ${nombre}`, c('color-text-on-brand-subtle'), marca, TEXTO)
    par(`foco sobre ${nombre}`, c('focus-ring-on-dark'), marca, NO_TEXTO)
  }

  return pares
}

describe('Contraste WCAG 2.2 AA de los tokens (RF-1)', () => {
  for (const [modo, tokens] of Object.entries(MODOS)) {
    it(`cumple todos los pares en el modo ${modo}`, () => {
      const fallos = paresDelModo(tokens)
        .map((par) => ({ ...par, razon: razonContraste(par.frente, par.fondo) }))
        .filter((par) => par.razon < par.minimo)
        .map((par) => `${par.descripcion}: ${par.razon.toFixed(2)}:1 < ${par.minimo}:1`)
      expect(fallos).toEqual([])
    })
  }

  it('el hero mantiene el texto legible sobre todo su degradado', () => {
    const p = paleta(RAIZ)
    for (const parada of ['navy-800', 'navy-650', 'blue-600']) {
      const fondo = p.color(parada)
      expect(razonContraste(p.en('color-text-on-brand', fondo), fondo)).toBeGreaterThanOrEqual(TEXTO)
    }
  })

  it('el portal ADMIN ya no redefine los estados ni el borde de los controles', () => {
    const admin = bloque(modernCss, "[data-visual='siaaf-modern']")
    const redefinidos = Object.keys(admin).filter(
      (nombre) => /^color-(success|warning|danger|info|neutral)-/.test(nombre) || nombre === 'color-border-control',
    )
    expect(redefinidos).toEqual([])
  })

  it('cada estado define la tríada completa', () => {
    for (const estado of ESTADOS) {
      for (const parte of ['bg-soft', 'bg', 'border', 'text', 'solid']) {
        expect(RAIZ[`color-${estado}-${parte}`], `--color-${estado}-${parte}`).toBeDefined()
      }
    }
  })

  it('calcula la razón de contraste de referencia (negro sobre blanco = 21:1)', () => {
    expect(razonContraste(aRgba('#000000'), aRgba('#ffffff'))).toBeCloseTo(21, 5)
  })
})
