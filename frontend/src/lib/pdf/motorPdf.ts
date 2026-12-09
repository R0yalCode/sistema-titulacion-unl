/**
 * Motor de previsualización de PDF **local** (antes de enviarlo al servidor).
 *
 * - Trabaja con el `File` elegido por el usuario: el contenido se lee en
 *   memoria (`arrayBuffer`) y nunca se sube ni se envía a servicios externos.
 * - La biblioteca (`pdfjs-dist`) se carga bajo demanda, solo al abrir una
 *   vista previa, para no penalizar el resto de la aplicación.
 * - `destruir()` libera el documento y el worker; debe llamarse al cambiar o
 *   cerrar el archivo.
 */

export type CodigoErrorPdf = 'danado' | 'protegido' | 'ilegible'

const MENSAJES: Record<CodigoErrorPdf, string> = {
  danado: 'El archivo PDF está dañado o incompleto y no se puede previsualizar.',
  protegido:
    'El PDF está protegido con contraseña y no se puede previsualizar. Elija una versión sin protección.',
  ilegible: 'No se pudo generar la vista previa de este PDF en el navegador.',
}

export class ErrorPrevisualizacionPdf extends Error {
  readonly codigo: CodigoErrorPdf

  constructor(codigo: CodigoErrorPdf, causa?: unknown) {
    super(MENSAJES[codigo], { cause: causa })
    this.name = 'ErrorPrevisualizacionPdf'
    this.codigo = codigo
  }
}

export type TamanioPagina = { ancho: number; alto: number }

export type DocumentoPdf = {
  readonly numPaginas: number
  /** Tamaño de la página `numero` (desde 1) a escala 1, en px CSS. */
  tamanioPagina(numero: number): Promise<TamanioPagina>
  /** Dibuja la página `numero` en el canvas a la escala indicada (1 = 100 %). */
  renderizarPagina(
    numero: number,
    canvas: HTMLCanvasElement,
    escala: number,
    signal?: AbortSignal,
  ): Promise<void>
  destruir(): Promise<void>
}

/** Contrato que cumple el adaptador de la biblioteca de PDF (inyectable en pruebas). */
export type AdaptadorPdf = {
  abrir(datos: Uint8Array): Promise<DocumentoPdf>
}

/** Clasifica los errores de la biblioteca por su nombre (estable entre versiones). */
export function clasificarErrorPdf(error: unknown): ErrorPrevisualizacionPdf {
  if (error instanceof ErrorPrevisualizacionPdf) {
    return error
  }
  const nombre = error instanceof Error ? error.name : ''
  if (nombre === 'PasswordException') {
    return new ErrorPrevisualizacionPdf('protegido', error)
  }
  if (
    nombre === 'InvalidPDFException' ||
    nombre === 'FormatError' ||
    nombre === 'MissingPDFException'
  ) {
    return new ErrorPrevisualizacionPdf('danado', error)
  }
  return new ErrorPrevisualizacionPdf('ilegible', error)
}

async function adaptadorPorDefecto(): Promise<AdaptadorPdf> {
  const modulo = await import('./adaptadorPdfjs')
  return modulo.adaptadorPdfjs
}

/**
 * Abre el PDF local para previsualizarlo. Rechaza con `ErrorPrevisualizacionPdf`
 * (dañado, protegido o ilegible); nunca asume que el documento es válido.
 */
export async function abrirPdfLocal(
  archivo: Blob,
  obtenerAdaptador: () => Promise<AdaptadorPdf> = adaptadorPorDefecto,
): Promise<DocumentoPdf> {
  try {
    const [adaptador, buffer] = await Promise.all([obtenerAdaptador(), archivo.arrayBuffer()])
    const documento = await adaptador.abrir(new Uint8Array(buffer))
    if (documento.numPaginas < 1) {
      await documento.destruir()
      throw new ErrorPrevisualizacionPdf('danado')
    }
    return documento
  } catch (error) {
    throw clasificarErrorPdf(error)
  }
}
