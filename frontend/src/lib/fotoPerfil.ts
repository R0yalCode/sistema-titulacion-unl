/**
 * Fotografía de perfil en el navegador (P3): validación previa y geometría
 * del recorte cuadrado. Es complementaria: el servidor vuelve a validar la
 * firma, el tipo, las dimensiones y la integridad, y re-codifica la imagen
 * sin metadatos. Aquí solo se evitan envíos evidentemente inválidos.
 */

export const TAMANIO_MAXIMO_FOTO = 5 * 1024 * 1024
export const LADO_MINIMO_FOTO = 64
/** Lado del recorte que se envía (el servidor normaliza a 512 px). */
export const LADO_RECORTE = 512
export const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp'] as const
export const ACCEPT_FOTO = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'

export type ResultadoValidacionFoto = { valida: true } | { valida: false; mensaje: string }

type FormatoFoto = 'image/jpeg' | 'image/png' | 'image/webp'

/** Formato según los bytes mágicos (no según la extensión ni el tipo declarado). */
export function formatoPorFirma(bytes: Uint8Array): FormatoFoto | null {
  const empieza = (firma: number[], desde = 0) => firma.every((byte, i) => bytes[desde + i] === byte)
  if (empieza([0xff, 0xd8, 0xff])) {
    return 'image/jpeg'
  }
  if (empieza([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return 'image/png'
  }
  // RIFF....WEBP
  if (empieza([0x52, 0x49, 0x46, 0x46]) && empieza([0x57, 0x45, 0x42, 0x50], 8)) {
    return 'image/webp'
  }
  return null
}

export async function validarFotografia(archivo: File): Promise<ResultadoValidacionFoto> {
  if (!(TIPOS_FOTO as readonly string[]).includes(archivo.type)) {
    return { valida: false, mensaje: 'Formato no permitido. Use una fotografía JPEG, PNG o WebP.' }
  }
  if (archivo.size === 0) {
    return { valida: false, mensaje: 'El archivo está vacío.' }
  }
  if (archivo.size > TAMANIO_MAXIMO_FOTO) {
    return { valida: false, mensaje: 'La fotografía supera el tamaño máximo de 5 MB.' }
  }
  const cabecera = new Uint8Array(await archivo.slice(0, 16).arrayBuffer())
  const formato = formatoPorFirma(cabecera)
  if (formato === null) {
    return { valida: false, mensaje: 'El archivo no parece ser una imagen JPEG, PNG o WebP válida.' }
  }
  if (formato !== archivo.type) {
    return { valida: false, mensaje: 'El tipo del archivo no coincide con su contenido.' }
  }
  return { valida: true }
}

// --- Geometría del recorte --------------------------------------------------

export type Dimensiones = { ancho: number; alto: number }
export type Desplazamiento = { x: number; y: number }
export type AreaRecorte = { x: number; y: number; lado: number }

export const ZOOM_RECORTE_MIN = 1
export const ZOOM_RECORTE_MAX = 3

/**
 * Escala con la que la imagen se muestra en el visor cuadrado: a zoom 1 el
 * lado menor ocupa todo el visor (cubre el círculo sin bandas vacías).
 */
export function escalaVisor(imagen: Dimensiones, visor: number, zoom: number): number {
  return (visor / Math.min(imagen.ancho, imagen.alto)) * zoom
}

/**
 * Limita el desplazamiento (en px del visor, respecto al centro) para que la
 * imagen siempre cubra el visor por completo.
 */
export function limitarDesplazamiento(
  imagen: Dimensiones,
  visor: number,
  zoom: number,
  desplazamiento: Desplazamiento,
): Desplazamiento {
  const escala = escalaVisor(imagen, visor, zoom)
  const maxX = Math.max(0, (imagen.ancho * escala - visor) / 2)
  const maxY = Math.max(0, (imagen.alto * escala - visor) / 2)
  const acotar = (valor: number, max: number) => Math.min(max, Math.max(-max, valor))
  return { x: acotar(desplazamiento.x, maxX), y: acotar(desplazamiento.y, maxY) }
}

/** Área cuadrada de la imagen original (en sus píxeles) visible en el visor. */
export function areaRecorte(imagen: Dimensiones, visor: number, zoom: number, desplazamiento: Desplazamiento): AreaRecorte {
  const escala = escalaVisor(imagen, visor, zoom)
  const { x, y } = limitarDesplazamiento(imagen, visor, zoom, desplazamiento)
  const lado = visor / escala
  return {
    x: imagen.ancho / 2 - x / escala - lado / 2,
    y: imagen.alto / 2 - y / escala - lado / 2,
    lado,
  }
}

/**
 * Dibuja el área recortada en un lienzo cuadrado y la devuelve como JPEG.
 * El servidor la vuelve a decodificar y la guarda como WebP sin metadatos.
 */
export async function exportarRecorte(fuente: CanvasImageSource, area: AreaRecorte, lado = LADO_RECORTE): Promise<File> {
  const lienzo = document.createElement('canvas')
  lienzo.width = lado
  lienzo.height = lado
  const contexto = lienzo.getContext('2d')
  if (!contexto) {
    throw new Error('El navegador no permite preparar la fotografía.')
  }
  contexto.fillStyle = '#ffffff'
  contexto.fillRect(0, 0, lado, lado)
  contexto.imageSmoothingQuality = 'high'
  contexto.drawImage(fuente, area.x, area.y, area.lado, area.lado, 0, 0, lado, lado)
  const blob = await new Promise<Blob | null>((resolve) => lienzo.toBlob(resolve, 'image/jpeg', 0.92))
  if (!blob) {
    throw new Error('No se pudo preparar la fotografía.')
  }
  return new File([blob], 'foto-perfil.jpg', { type: 'image/jpeg' })
}
