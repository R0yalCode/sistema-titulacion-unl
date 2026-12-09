import { useId } from 'react'
import { Alert } from './Alert'
import { Checkbox } from './Checkbox'
import styles from './ConfirmacionRevision.module.css'

export const TEXTO_AVISO_REVISION =
  'Antes de enviar, revise cuidadosamente el documento seleccionado y compruebe que corresponde al trámite que está realizando. Una vez enviado, el documento no podrá retirarse ni sustituirse mediante esta operación.'

export const TEXTO_CONFIRMACION_REVISION = 'He revisado el documento y confirmo que es el correcto'

export type ConfirmacionRevisionProps = {
  checked: boolean
  onChange: (marcado: boolean) => void
  /** Deshabilitada mientras no haya una vista previa correcta o durante el envío. */
  disabled?: boolean
  /** Explica por qué la casilla está deshabilitada. */
  motivoDeshabilitado?: string
}

/** Aviso institucional y casilla obligatoria (sin marcar por defecto) antes del envío. */
export function ConfirmacionRevision({
  checked,
  onChange,
  disabled = false,
  motivoDeshabilitado,
}: ConfirmacionRevisionProps) {
  const ayudaId = useId()
  const mostrarMotivo = disabled && motivoDeshabilitado

  return (
    <div className={styles.confirmacion}>
      <Alert variant="warning">
        <strong>IMPORTANTE:</strong> {TEXTO_AVISO_REVISION}
      </Alert>
      <div className={[styles.casilla, checked && styles.casillaMarcada].filter(Boolean).join(' ')}>
        <Checkbox
          aria-describedby={mostrarMotivo ? ayudaId : undefined}
          checked={checked}
          disabled={disabled}
          label={TEXTO_CONFIRMACION_REVISION}
          onChange={(event) => onChange(event.target.checked)}
        />
        {mostrarMotivo && (
          <p className={styles.ayuda} id={ayudaId}>
            {motivoDeshabilitado}
          </p>
        )}
      </div>
    </div>
  )
}
