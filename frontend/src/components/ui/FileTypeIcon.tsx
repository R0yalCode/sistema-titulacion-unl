import { useId } from 'react'
import styles from './FileTypeIcon.module.css'

export type FileTypeIconTone = 'neutral' | 'progress' | 'success' | 'danger'

export type FileTypeIconProps = {
  /** Nombre del archivo: de su extensión sale la etiqueta del icono (PDF, DOCX…). */
  fileName: string
  /**
   * Nivel de llenado entre 0 y 100. `null` indica progreso desconocido
   * (animación indeterminada, sin inventar un porcentaje); `undefined`, sin relleno.
   */
  fill?: number | null
  tone?: FileTypeIconTone
  /** Tamaño en píxeles del lado mayor. */
  size?: number
  className?: string
}

/** Etiqueta del tipo de archivo a partir de su extensión (máximo 4 caracteres). */
export function fileTypeLabel(fileName: string): string {
  const match = /\.([a-z0-9]+)$/i.exec(fileName.trim())
  return match?.[1] ? match[1].slice(0, 4).toUpperCase() : 'ARCH'
}

// Contorno de una hoja con la esquina doblada (viewBox 0 0 40 52).
const HOJA =
  'M6 1.5h20.5L38.5 13.5V47a3.5 3.5 0 0 1-3.5 3.5H6A3.5 3.5 0 0 1 2.5 47V5A3.5 3.5 0 0 1 6 1.5Z'
const DOBLEZ = 'M26.5 1.5V10a3.5 3.5 0 0 0 3.5 3.5h8.5'

/**
 * Icono decorativo de un archivo que se "llena" según el progreso real de
 * subida. Es `aria-hidden`: el estado accesible lo comunica el componente que
 * lo usa (FileUploadProgress / FileShredder).
 */
export function FileTypeIcon({
  fileName,
  fill,
  tone = 'neutral',
  size = 48,
  className,
}: FileTypeIconProps) {
  const known = typeof fill === 'number'
  const level = known ? Math.min(100, Math.max(0, fill)) : 0
  // useId evita ids duplicados cuando hay varios iconos en la misma vista.
  const clipId = `sgt-hoja-${useId().replace(/:/g, '')}`

  return (
    <svg
      aria-hidden="true"
      className={[styles.icon, styles[tone], className].filter(Boolean).join(' ')}
      data-fill={known ? Math.round(level) : fill === null ? 'indeterminado' : 'vacio'}
      focusable="false"
      height={size}
      viewBox="0 0 40 52"
      width={(size * 40) / 52}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={HOJA} />
        </clipPath>
      </defs>
      <path className={styles.sheet} d={HOJA} />
      {fill !== undefined && (
        <g clipPath={`url(#${clipId})`}>
          {known ? (
            <rect
              className={styles.fill}
              height="52"
              style={{ transform: `translateY(${100 - level}%)` }}
              width="40"
              x="0"
              y="0"
            />
          ) : (
            <rect
              className={`${styles.fill} ${styles.indeterminate}`}
              height="52"
              width="40"
              x="0"
              y="0"
            />
          )}
        </g>
      )}
      <path className={styles.outline} d={HOJA} />
      <path className={styles.fold} d={DOBLEZ} />
      <text className={styles.label} textAnchor="middle" x="20" y="37">
        {fileTypeLabel(fileName)}
      </text>
    </svg>
  )
}
