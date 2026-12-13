import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import {
  ErrorPrevisualizacionPdf,
  abrirPdfLocal,
  clasificarErrorPdf,
  type DocumentoPdf,
} from '@/lib/pdf/motorPdf'
import { Alert } from './Alert'
import { Button } from './Button'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './icons'
import styles from './PdfPreview.module.css'

export type EstadoVistaPrevia = 'cargando' | 'lista' | 'error'

export type PdfPreviewProps = {
  file: File
  /** Informa al consumidor si la vista previa se generó (solo entonces puede darse por revisado). */
  onEstadoChange?: (estado: EstadoVistaPrevia, error?: ErrorPrevisualizacionPdf) => void
  /** Si se indica, se ofrece "Cerrar vista previa". */
  onClose?: () => void
  /** Qué hacer si no se puede mostrar. */
  ayudaError?: string
  /** Inyectable en pruebas; por defecto, el motor local con pdf.js. */
  abrirDocumento?: (file: File) => Promise<DocumentoPdf>
}

export const ZOOM_MIN = 0.5
export const ZOOM_MAX = 3
export const ZOOM_PASO = 0.25
/**
 * "Ajustar al ancho" puede bajar del 50 % en contenedores muy estrechos
 * (teléfonos) para no forzar un desplazamiento horizontal. El zoom manual
 * sigue acotado entre ZOOM_MIN y ZOOM_MAX.
 */
export const ZOOM_AJUSTE_MIN = 0.25

function acotar(escala: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(escala * 100) / 100))
}

/**
 * Visor del PDF **local** antes de enviarlo: páginas, zoom y ajuste al ancho.
 * El documento se abre en memoria y se libera (`destruir`) al cambiar de
 * archivo o al cerrar la vista previa.
 */
export function PdfPreview({
  file,
  onEstadoChange,
  onClose,
  ayudaError = 'Seleccione otro archivo para continuar.',
  abrirDocumento = abrirPdfLocal,
}: PdfPreviewProps) {
  const tituloId = useId()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const lienzoRef = useRef<HTMLDivElement>(null)
  const [documento, setDocumento] = useState<DocumentoPdf | null>(null)
  const [error, setError] = useState<ErrorPrevisualizacionPdf | null>(null)
  const [pagina, setPagina] = useState(1)
  const [escala, setEscala] = useState(1)
  const [ajustar, setAjustar] = useState(true)
  // Última combinación página/escala dibujada: "renderizando" se deriva de ella.
  const [dibujada, setDibujada] = useState<string | null>(null)
  // Al cambiar de archivo se reinicia el visor durante el render (patrón de
  // React para ajustar estado a una prop), no dentro de un efecto.
  const [archivoActual, setArchivoActual] = useState(file)
  if (archivoActual !== file) {
    setArchivoActual(file)
    setDocumento(null)
    setError(null)
    setPagina(1)
    setAjustar(true)
    setDibujada(null)
  }
  const onEstadoRef = useRef(onEstadoChange)
  useEffect(() => {
    onEstadoRef.current = onEstadoChange
  }, [onEstadoChange])

  // Apertura y liberación del documento local.
  useEffect(() => {
    let vigente = true
    let abierto: DocumentoPdf | null = null
    onEstadoRef.current?.('cargando')

    abrirDocumento(file)
      .then((doc) => {
        if (!vigente) {
          void doc.destruir()
          return
        }
        abierto = doc
        setDocumento(doc)
      })
      .catch((causa: unknown) => {
        if (!vigente) {
          return
        }
        const clasificado = clasificarErrorPdf(causa)
        setError(clasificado)
        onEstadoRef.current?.('error', clasificado)
      })

    return () => {
      vigente = false
      void abierto?.destruir()
    }
  }, [file, abrirDocumento])

  // Ajuste al ancho disponible (también al redimensionar la ventana).
  const calcularAjuste = useCallback(async () => {
    if (!documento || !ajustar) {
      return
    }
    const { ancho } = await documento.tamanioPagina(pagina)
    const disponible = (lienzoRef.current?.clientWidth ?? 0) - 24
    if (!(disponible > 0 && ancho > 0)) {
      setEscala(1)
      return
    }
    // Redondeo hacia abajo: la página nunca supera el ancho disponible.
    const ajuste = Math.floor((disponible / ancho) * 100) / 100
    setEscala(Math.min(ZOOM_MAX, Math.max(ZOOM_AJUSTE_MIN, ajuste)))
  }, [documento, ajustar, pagina])

  useEffect(() => {
    void calcularAjuste()
    if (!ajustar || typeof ResizeObserver === 'undefined' || !lienzoRef.current) {
      return
    }
    const observador = new ResizeObserver(() => void calcularAjuste())
    observador.observe(lienzoRef.current)
    return () => observador.disconnect()
  }, [calcularAjuste, ajustar])

  // Dibujo de la página actual; se cancela si cambia antes de terminar.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!documento || !canvas) {
      return
    }
    const control = new AbortController()
    documento
      .renderizarPagina(pagina, canvas, escala, control.signal)
      .then(() => {
        if (!control.signal.aborted) {
          setDibujada(`${pagina}@${escala}`)
          onEstadoRef.current?.('lista')
        }
      })
      .catch((causa: unknown) => {
        if (control.signal.aborted) {
          return
        }
        const clasificado = clasificarErrorPdf(causa)
        setError(clasificado)
        onEstadoRef.current?.('error', clasificado)
      })
    return () => control.abort()
  }, [documento, pagina, escala])

  const total = documento?.numPaginas ?? 0
  const renderizando = documento !== null && dibujada !== `${pagina}@${escala}`
  const irA = (destino: number) => setPagina(Math.min(Math.max(1, destino), Math.max(1, total)))
  const cambiarZoom = (delta: number) => {
    setAjustar(false)
    setEscala((actual) => acotar(actual + delta))
  }

  function manejarTeclado(event: KeyboardEvent<HTMLDivElement>) {
    const acciones: Record<string, () => void> = {
      ArrowLeft: () => irA(pagina - 1),
      PageUp: () => irA(pagina - 1),
      ArrowRight: () => irA(pagina + 1),
      PageDown: () => irA(pagina + 1),
      Home: () => irA(1),
      End: () => irA(total),
      '+': () => cambiarZoom(ZOOM_PASO),
      '=': () => cambiarZoom(ZOOM_PASO),
      '-': () => cambiarZoom(-ZOOM_PASO),
      '0': () => setAjustar(true),
    }
    const accion = acciones[event.key]
    if (accion && documento) {
      event.preventDefault()
      accion()
    }
  }

  return (
    <section aria-labelledby={tituloId} className={styles.visor}>
      <header className={styles.cabecera}>
        <p className={styles.titulo} id={tituloId} title={file.name}>
          Vista previa: <span className={styles.nombre}>{file.name}</span>
        </p>
        {onClose && (
          <Button aria-label="Cerrar vista previa" onClick={onClose} size="sm" variant="ghost">
            <CloseIcon />
          </Button>
        )}
      </header>

      {error ? (
        <div className={styles.error}>
          <Alert title="No se puede previsualizar el documento" variant="danger">
            {error.message} {ayudaError}
          </Alert>
        </div>
      ) : (
        <>
          <div aria-label="Controles de la vista previa" className={styles.barra} role="toolbar">
            <div className={styles.grupo}>
              <Button
                aria-label="Página anterior"
                disabled={!documento || pagina <= 1}
                onClick={() => irA(pagina - 1)}
                size="sm"
                variant="secondary"
              >
                <ChevronLeftIcon />
              </Button>
              <span aria-live="polite" className={styles.paginas}>
                {documento ? `Página ${pagina} de ${total}` : 'Cargando…'}
              </span>
              <Button
                aria-label="Página siguiente"
                disabled={!documento || pagina >= total}
                onClick={() => irA(pagina + 1)}
                size="sm"
                variant="secondary"
              >
                <ChevronRightIcon />
              </Button>
            </div>
            <div className={styles.grupo}>
              <Button
                aria-label="Alejar"
                disabled={!documento || escala <= ZOOM_MIN}
                onClick={() => cambiarZoom(-ZOOM_PASO)}
                size="sm"
                variant="secondary"
              >
                −
              </Button>
              <span className={styles.zoom}>{Math.round(escala * 100)} %</span>
              <Button
                aria-label="Acercar"
                disabled={!documento || escala >= ZOOM_MAX}
                onClick={() => cambiarZoom(ZOOM_PASO)}
                size="sm"
                variant="secondary"
              >
                +
              </Button>
              <Button
                aria-pressed={ajustar}
                disabled={!documento}
                onClick={() => setAjustar(true)}
                size="sm"
                variant="ghost"
              >
                Ajustar al ancho
              </Button>
            </div>
          </div>

          {/* eslint-disable jsx-a11y/no-noninteractive-tabindex, jsx-a11y/no-noninteractive-element-interactions -- patrón WCAG/ARIA APG: región con scroll enfocable y atajos de teclado documentados en su nombre */}
          <div
            aria-label={`Documento ${file.name}. Use las flechas para cambiar de página y + o − para el zoom.`}
            className={styles.lienzo}
            onKeyDown={manejarTeclado}
            ref={lienzoRef}
            role="region"
            tabIndex={0}
          >
            {/* eslint-enable jsx-a11y/no-noninteractive-tabindex, jsx-a11y/no-noninteractive-element-interactions */}
            {!documento && <div aria-hidden="true" className={styles.esqueleto} />}
            <canvas
              aria-label={documento ? `Página ${pagina} de ${total} de ${file.name}` : undefined}
              className={[styles.pagina, renderizando && styles.paginaCargando]
                .filter(Boolean)
                .join(' ')}
              hidden={!documento}
              ref={canvasRef}
              role="img"
            />
          </div>
        </>
      )}
    </section>
  )
}
