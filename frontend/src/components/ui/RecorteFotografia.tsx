import { useEffect, useId, useRef, useState, type PointerEvent } from 'react'
import {
  areaRecorte,
  exportarRecorte,
  limitarDesplazamiento,
  escalaVisor,
  ZOOM_RECORTE_MAX,
  ZOOM_RECORTE_MIN,
  LADO_MINIMO_FOTO,
  type AreaRecorte,
  type Desplazamiento,
  type Dimensiones,
} from '@/lib/fotoPerfil'
import { Button } from './Button'
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from './icons'
import styles from './RecorteFotografia.module.css'

const LADO_VISOR = 240
const PASO_MOVIMIENTO = 12

export type RecorteFotografiaProps = {
  archivo: File
  /** Recibe la fotografía recortada (cuadrada, JPEG) lista para enviar. */
  onConfirmar: (recorte: File) => void
  onCancelar: () => void
  /** Mientras se envía: controles deshabilitados. */
  ocupado?: boolean
  /** Inyectables en pruebas (jsdom no decodifica imágenes ni tiene canvas). */
  cargarImagen?: (url: string) => Promise<HTMLImageElement>
  exportar?: (imagen: HTMLImageElement, area: AreaRecorte) => Promise<File>
}

function cargarImagenNavegador(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const imagen = new Image()
    imagen.decoding = 'async'
    imagen.onload = () => resolve(imagen)
    imagen.onerror = () => reject(new Error('imagen'))
    imagen.src = url
  })
}

/**
 * Recorte cuadrado con resultado circular (P3). La fotografía se lee en
 * local (URL de objeto, liberada al desmontar o cambiar de archivo); se
 * centra arrastrándola o con los botones de dirección y se ajusta con el
 * zoom. Accesible por teclado sin gestos: botones y control deslizante.
 */
export function RecorteFotografia({
  archivo,
  onConfirmar,
  onCancelar,
  ocupado = false,
  cargarImagen = cargarImagenNavegador,
  exportar = exportarRecorte,
}: RecorteFotografiaProps) {
  const zoomId = useId()
  const ayudaId = useId()
  // Resultado de leer el archivo actual (URL de objeto e imagen decodificada).
  const [carga, setCarga] = useState<{
    archivo: File
    url: string
    imagen: HTMLImageElement | null
    dimensiones: Dimensiones | null
    error: string | null
  } | null>(null)
  const [errorExportar, setErrorExportar] = useState<string | null>(null)
  const [zoom, setZoom] = useState(ZOOM_RECORTE_MIN)
  const [desplazamiento, setDesplazamiento] = useState<Desplazamiento>({ x: 0, y: 0 })
  const [preparando, setPreparando] = useState(false)
  const arrastre = useRef<{ x: number; y: number; origen: Desplazamiento } | null>(null)

  // Otro archivo: el encuadre vuelve al centro (ajuste de estado durante el render).
  const [archivoActual, setArchivoActual] = useState(archivo)
  if (archivo !== archivoActual) {
    setArchivoActual(archivo)
    setZoom(ZOOM_RECORTE_MIN)
    setDesplazamiento({ x: 0, y: 0 })
    setErrorExportar(null)
  }

  // Lectura local: la URL de objeto se libera al cambiar de archivo o desmontar.
  useEffect(() => {
    const url = URL.createObjectURL(archivo)
    let vigente = true
    cargarImagen(url)
      .then((cargada) => {
        if (!vigente) {
          return
        }
        const ancho = cargada.naturalWidth
        const alto = cargada.naturalHeight
        const pequena = Math.min(ancho, alto) < LADO_MINIMO_FOTO
        setCarga({
          archivo,
          url,
          imagen: pequena ? null : cargada,
          dimensiones: pequena ? null : { ancho, alto },
          error: pequena ? `La fotografía debe medir al menos ${LADO_MINIMO_FOTO} × ${LADO_MINIMO_FOTO} píxeles.` : null,
        })
      })
      .catch(() => {
        if (vigente) {
          setCarga({
            archivo,
            url,
            imagen: null,
            dimensiones: null,
            error: 'No se pudo leer la imagen: el archivo está dañado o no es una fotografía.',
          })
        }
      })
    return () => {
      vigente = false
      URL.revokeObjectURL(url)
    }
  }, [archivo, cargarImagen])

  const actual = carga?.archivo === archivo ? carga : null
  const url = actual?.url ?? null
  const imagen = actual?.imagen ?? null
  const dimensiones = actual?.dimensiones ?? null
  const error = actual?.error ?? errorExportar

  const bloqueado = ocupado || preparando || !dimensiones

  function mover(dx: number, dy: number) {
    if (!dimensiones) {
      return
    }
    setDesplazamiento((actual) =>
      limitarDesplazamiento(dimensiones, LADO_VISOR, zoom, { x: actual.x + dx, y: actual.y + dy }),
    )
  }

  function cambiarZoom(nuevo: number) {
    if (!dimensiones) {
      return
    }
    setZoom(nuevo)
    setDesplazamiento((actual) => limitarDesplazamiento(dimensiones, LADO_VISOR, nuevo, actual))
  }

  function iniciarArrastre(event: PointerEvent<HTMLDivElement>) {
    if (bloqueado) {
      return
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    arrastre.current = { x: event.clientX, y: event.clientY, origen: desplazamiento }
  }

  function arrastrar(event: PointerEvent<HTMLDivElement>) {
    const inicio = arrastre.current
    if (!inicio || !dimensiones) {
      return
    }
    setDesplazamiento(
      limitarDesplazamiento(dimensiones, LADO_VISOR, zoom, {
        x: inicio.origen.x + event.clientX - inicio.x,
        y: inicio.origen.y + event.clientY - inicio.y,
      }),
    )
  }

  async function confirmar() {
    if (!imagen || !dimensiones || bloqueado) {
      return
    }
    setPreparando(true)
    setErrorExportar(null)
    try {
      onConfirmar(await exportar(imagen, areaRecorte(dimensiones, LADO_VISOR, zoom, desplazamiento)))
    } catch {
      setErrorExportar('No se pudo preparar la fotografía. Intente con otra imagen.')
    } finally {
      setPreparando(false)
    }
  }

  const escala = dimensiones ? escalaVisor(dimensiones, LADO_VISOR, zoom) : 1

  return (
    <div className={styles.recorte}>
      <div className={styles.zona}>
        <div
          aria-describedby={ayudaId}
          aria-label="Vista previa del recorte de la fotografía"
          className={[styles.visor, !bloqueado && styles.arrastrable].filter(Boolean).join(' ')}
          onPointerCancel={() => (arrastre.current = null)}
          onPointerDown={iniciarArrastre}
          onPointerMove={arrastrar}
          onPointerUp={() => (arrastre.current = null)}
          role="img"
          style={{ width: LADO_VISOR, height: LADO_VISOR }}
        >
          {url && dimensiones && (
            <img
              alt=""
              className={styles.imagen}
              draggable={false}
              src={url}
              style={{
                width: dimensiones.ancho * escala,
                height: dimensiones.alto * escala,
                transform: `translate(-50%, -50%) translate(${desplazamiento.x}px, ${desplazamiento.y}px)`,
              }}
            />
          )}
          <span aria-hidden="true" className={styles.mascara} />
        </div>
        <p className={styles.ayuda} id={ayudaId}>
          Arrastre la fotografía o use los botones para centrarla. El círculo muestra cómo se verá.
        </p>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.controles}>
        <label className={styles.zoom} htmlFor={zoomId}>
          <span>Zoom</span>
          <input
            disabled={bloqueado}
            id={zoomId}
            max={ZOOM_RECORTE_MAX}
            min={ZOOM_RECORTE_MIN}
            onChange={(event) => cambiarZoom(Number(event.target.value))}
            step={0.05}
            type="range"
            value={zoom}
          />
          <output aria-hidden="true">{Math.round(zoom * 100)} %</output>
        </label>
        <div aria-label="Mover la fotografía" className={styles.direcciones} role="group">
          <Button aria-label="Mover hacia arriba" disabled={bloqueado} onClick={() => mover(0, -PASO_MOVIMIENTO)} size="sm" variant="secondary">
            <ChevronDownIcon className={styles.arriba} size={16} />
          </Button>
          <Button aria-label="Mover a la izquierda" disabled={bloqueado} onClick={() => mover(-PASO_MOVIMIENTO, 0)} size="sm" variant="secondary">
            <ChevronLeftIcon size={16} />
          </Button>
          <Button
            disabled={bloqueado}
            onClick={() => {
              setZoom(ZOOM_RECORTE_MIN)
              setDesplazamiento({ x: 0, y: 0 })
            }}
            size="sm"
            variant="ghost"
          >
            Centrar
          </Button>
          <Button aria-label="Mover a la derecha" disabled={bloqueado} onClick={() => mover(PASO_MOVIMIENTO, 0)} size="sm" variant="secondary">
            <ChevronRightIcon size={16} />
          </Button>
          <Button aria-label="Mover hacia abajo" disabled={bloqueado} onClick={() => mover(0, PASO_MOVIMIENTO)} size="sm" variant="secondary">
            <ChevronDownIcon size={16} />
          </Button>
        </div>
      </div>

      <div className={styles.acciones}>
        <Button disabled={ocupado || preparando} onClick={onCancelar} variant="ghost">
          Cancelar
        </Button>
        <Button disabled={bloqueado} loading={ocupado || preparando} onClick={() => void confirmar()}>
          Usar esta fotografía
        </Button>
      </div>
    </div>
  )
}
