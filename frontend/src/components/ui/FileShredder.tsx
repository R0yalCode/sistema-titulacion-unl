import { useEffect, useRef } from 'react'
import { FileTypeIcon } from './FileTypeIcon'
import styles from './FileShredder.module.css'

export type FileShredderProps = {
  fileName: string
  /** Se invoca una sola vez, cuando termina la animación (o de inmediato con movimiento reducido). */
  onComplete: () => void
}

/** Duración total de la animación (ms); margen de seguridad si no llega `animationend`. */
export const SHREDDER_DURATION_MS = 1100
const TIRAS = 7

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

/**
 * Microanimación de eliminación (T2): el documento baja hacia la ranura de
 * una trituradora y sale convertido en tiras que caen y se desvanecen.
 * Es solo la representación visual: quien la usa decide **cuándo** se
 * muestra (después de que la eliminación sea real) y qué hace al terminar.
 */
export function FileShredder({ fileName, onComplete }: FileShredderProps) {
  const done = useRef(false)
  const lastStrip = useRef<HTMLSpanElement>(null)
  const onCompleteRef = useRef(onComplete)
  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  function finish() {
    if (done.current) {
      return
    }
    done.current = true
    onCompleteRef.current()
  }

  useEffect(() => {
    if (prefersReducedMotion()) {
      finish()
      return
    }
    // Listener nativo: fiable en todos los navegadores (y en jsdom).
    const strip = lastStrip.current
    strip?.addEventListener('animationend', finish)
    // Respaldo por si el navegador no emite animationend (pestaña oculta, etc.).
    const timer = window.setTimeout(finish, SHREDDER_DURATION_MS + 300)
    return () => {
      strip?.removeEventListener('animationend', finish)
      window.clearTimeout(timer)
    }
    // finish solo usa refs: el efecto se ejecuta una vez por montaje.
  }, [])

  return (
    <div className={styles.shredder} data-testid="file-shredder">
      <span className="sr-only" role="status">
        Quitando {fileName}…
      </span>
      <div aria-hidden="true" className={styles.stage}>
        <div className={styles.paperWindow}>
          <div className={styles.paper}>
            <FileTypeIcon fileName={fileName} size={44} tone="neutral" />
          </div>
        </div>
        <svg className={styles.machine} viewBox="0 0 80 30">
          <rect className={styles.body} height="26" rx="6" width="76" x="2" y="2" />
          <rect className={styles.slot} height="3" rx="1.5" width="48" x="16" y="6" />
          <circle className={styles.led} cx="66" cy="20" r="2.4" />
          <path
            className={styles.teeth}
            d="M14 28v-3M22 28v-3M30 28v-3M38 28v-3M46 28v-3M54 28v-3M62 28v-3"
          />
        </svg>
        <div className={styles.strips}>
          {Array.from({ length: TIRAS }, (_, index) => (
            <span
              className={styles.strip}
              key={index}
              ref={index === TIRAS - 1 ? lastStrip : undefined}
              style={{ animationDelay: `${280 + index * 45}ms` }}
            />
          ))}
        </div>
      </div>
      <p className={styles.caption}>{fileName}</p>
    </div>
  )
}
