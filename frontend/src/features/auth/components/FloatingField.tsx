import type { InputHTMLAttributes, ReactNode } from 'react'
import styles from './FloatingField.module.css'

export type FloatingFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'placeholder'> & {
  id: string
  label: string
  /** Texto bajo el campo; su espacio se reserva aunque no haya mensaje. */
  message?: string
  /** El valor fue rechazado: marca el campo y anuncia `message`. */
  invalid?: boolean
  /** Control dentro del campo, al final (p. ej. mostrar la contraseña). */
  trailing?: ReactNode
}

/**
 * Campo con etiqueta flotante del SAC. La etiqueta ocupa el lugar del valor
 * mientras el campo está vacío y sin foco, y sube al borde al enfocarlo o al
 * tener contenido. Lo resuelve el CSS con `:placeholder-shown` (de ahí el
 * placeholder en blanco) y `:autofill`, así que también responde al
 * autocompletado del navegador, que no siempre emite `change`.
 */
export function FloatingField({
  id,
  label,
  message,
  invalid = false,
  trailing,
  required,
  className,
  ...rest
}: FloatingFieldProps) {
  const messageId = `${id}-message`

  return (
    <div className={styles.field}>
      <div className={styles.control}>
        <input
          aria-describedby={message ? messageId : undefined}
          aria-invalid={invalid || undefined}
          className={[styles.input, trailing && styles.withTrailing, className].filter(Boolean).join(' ')}
          id={id}
          placeholder=" "
          required={required}
          {...rest}
        />
        <label className={styles.label} htmlFor={id}>
          {label}:{required && <span aria-hidden="true">*</span>}
        </label>
        {trailing && <div className={styles.trailing}>{trailing}</div>}
      </div>
      <div className={styles.messageSlot}>
        {message && (
          <p className={styles.message} id={messageId} key={String(invalid)} role={invalid ? 'alert' : undefined}>
            {message}
          </p>
        )}
      </div>
    </div>
  )
}
