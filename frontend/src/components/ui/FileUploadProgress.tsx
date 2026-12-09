import type { ReactNode } from 'react'
import { Button } from './Button'
import { FileTypeIcon, type FileTypeIconTone } from './FileTypeIcon'
import styles from './FileUploadProgress.module.css'

export type UploadStatus = 'pendiente' | 'cargando' | 'completado' | 'error'

export type FileUploadProgressProps = {
  fileName: string
  fileSize?: number
  status: UploadStatus
  /**
   * Porcentaje real enviado (0–100) mientras `status` es `cargando`. `null` =
   * el navegador no conoce el total: se muestra "Subiendo…" sin porcentaje.
   */
  percent?: number | null
  /** Mensaje real del error (backend o red) cuando `status` es `error`. */
  errorMessage?: string
  /** Si se indica, el estado de error ofrece "Reintentar". */
  onRetry?: () => void
  /** Acciones adicionales (p. ej. "Quitar archivo"). */
  actions?: ReactNode
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const TONOS: Record<UploadStatus, FileTypeIconTone> = {
  pendiente: 'neutral',
  cargando: 'progress',
  completado: 'success',
  error: 'danger',
}

/**
 * Microanimación de carga (T1): el icono del tipo de archivo se llena con el
 * porcentaje **real** de subida. Al llegar al 100 % de envío sigue en
 * "Procesando en el servidor…" hasta que el consumidor marca `completado`
 * con la respuesta real; solo entonces se reproduce la confirmación.
 */
export function FileUploadProgress({
  fileName,
  fileSize,
  status,
  percent,
  errorMessage,
  onRetry,
  actions,
}: FileUploadProgressProps) {
  const known = typeof percent === 'number'
  const pct = known ? Math.min(100, Math.max(0, Math.round(percent))) : null
  const processing = status === 'cargando' && pct === 100

  let fill: number | null | undefined
  if (status === 'cargando') {
    fill = processing ? 100 : pct
  } else if (status === 'completado') {
    fill = 100
  } else if (status === 'error') {
    fill = known ? pct : undefined
  }

  let statusText: string
  switch (status) {
    case 'pendiente':
      statusText = 'Listo para subir'
      break
    case 'cargando':
      statusText = processing ? 'Procesando en el servidor…' : 'Subiendo…'
      break
    case 'completado':
      statusText = 'Subido correctamente'
      break
    case 'error':
      statusText = 'No se pudo subir'
      break
  }

  return (
    <div
      aria-label={`Archivo ${fileName}`}
      className={`${styles.card} ${styles[status]}`}
      role="group"
    >
      <div className={styles.visual}>
        <FileTypeIcon
          className={processing ? styles.processing : undefined}
          fileName={fileName}
          fill={fill}
          size={52}
          tone={TONOS[status]}
        />
        {status === 'completado' && (
          <svg aria-hidden="true" className={styles.badge} viewBox="0 0 24 24">
            <circle className={styles.badgeCircle} cx="12" cy="12" r="11" />
            <path className={styles.check} d="M7 12.5l3.2 3.2L17 9" />
          </svg>
        )}
        {status === 'error' && (
          <svg
            aria-hidden="true"
            className={`${styles.badge} ${styles.badgeError}`}
            viewBox="0 0 24 24"
          >
            <circle className={styles.badgeCircle} cx="12" cy="12" r="11" />
            <path className={styles.mark} d="M12 6.5v7M12 17.2v.3" />
          </svg>
        )}
      </div>

      <div className={styles.body}>
        <p className={styles.name} title={fileName}>
          {fileName}
        </p>
        <p className={styles.meta}>
          {fileSize !== undefined && <span>{formatFileSize(fileSize)}</span>}
          {/* Solo se anuncian los cambios de estado, no cada porcentaje. */}
          <span aria-live="polite" className={styles.status}>
            {statusText}
          </span>
          {status === 'cargando' && pct !== null && !processing && (
            <span aria-hidden="true" className={styles.percent}>
              {pct}%
            </span>
          )}
        </p>
        {status === 'cargando' && (
          <div
            aria-label={`Progreso de subida de ${fileName}`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={pct ?? undefined}
            aria-valuetext={
              processing
                ? 'Enviado; procesando en el servidor'
                : pct === null
                  ? 'Subiendo, progreso desconocido'
                  : `${pct} %`
            }
            className={styles.track}
            role="progressbar"
          >
            <span
              className={`${styles.bar} ${pct === null ? styles.barIndeterminate : ''}`}
              style={pct === null ? undefined : { transform: `scaleX(${pct / 100})` }}
            />
          </div>
        )}
        {status === 'error' && errorMessage && (
          <p className={styles.errorMessage} role="alert">
            {errorMessage}
          </p>
        )}
      </div>

      {(actions || (status === 'error' && onRetry)) && (
        <div className={styles.actions}>
          {status === 'error' && onRetry && (
            <Button size="sm" variant="secondary" onClick={onRetry}>
              Reintentar
            </Button>
          )}
          {actions}
        </div>
      )}
    </div>
  )
}
