import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './Button'
import { CloseIcon } from './icons'
import styles from './Modal.module.css'

export type ModalProps = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  /** Texto de apoyo bajo el título; se asocia con `aria-describedby`. */
  description?: string
  /**
   * Ancho máximo: `sm` para confirmaciones, `md` (por defecto) para
   * formularios, `xl` para formularios con revisión de documentos.
   */
  size?: 'sm' | 'md' | 'lg' | 'xl'
  /** Rol ARIA: `alertdialog` para confirmaciones que requieren respuesta. */
  role?: 'dialog' | 'alertdialog'
  /** Oculta el botón de cierre (p. ej. mientras se procesa una operación). */
  hideCloseButton?: boolean
}

/**
 * Diálogos abiertos, del más antiguo al más reciente. Con diálogos anidados
 * (p. ej. la confirmación de "Quitar archivo" dentro del modal de carga),
 * solo el superior atiende Escape y retiene el foco: Escape en la
 * confirmación no debe cerrar también el formulario que la contiene.
 */
const pilaDialogos: object[] = []

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Modal({
  open,
  title,
  onClose,
  children,
  description,
  size = 'md',
  role = 'dialog',
  hideCloseButton = false,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const titleId = useId()
  const descriptionId = useId()

  // La función de cierre más reciente, sin reiniciar el ciclo de apertura: los
  // consumidores suelen pasar `onClose` en línea y su identidad cambia en cada
  // render del padre (p. ej., en cada tecla de un campo controlado).
  useLayoutEffect(() => {
    onCloseRef.current = onClose
  })

  // Ciclo de apertura: depende solo de `open`. Si dependiera de `onClose`, cada
  // re-render del padre devolvería el foco fuera del diálogo y lo movería al
  // primer elemento enfocable (defecto detectado en V-08b).
  useEffect(() => {
    if (!open) {
      return
    }

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const marca = {}
    pilaDialogos.push(marca)

    const dialog = dialogRef.current
    const focusables = dialog ? Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) : []
    const initialTarget = focusables[0] ?? dialog
    initialTarget?.focus()

    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event: KeyboardEvent) {
      if (pilaDialogos[pilaDialogos.length - 1] !== marca) {
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }

      if (event.key !== 'Tab' || !dialog) {
        return
      }

      const currentFocusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
      const first = currentFocusables[0]
      const last = currentFocusables[currentFocusables.length - 1]

      if (!first || !last) {
        event.preventDefault()
        return
      }

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      } else if (!dialog.contains(document.activeElement)) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      pilaDialogos.splice(pilaDialogos.indexOf(marca), 1)
      document.body.style.overflow = originalOverflow
      // Solo si el elemento que abrió el diálogo sigue en el documento.
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus()
      }
    }
  }, [open])

  if (!open) {
    return null
  }

  return createPortal(
    <div className={styles.overlay}>
      <div
        aria-describedby={description ? descriptionId : undefined}
        aria-labelledby={titleId}
        aria-modal="true"
        className={`${styles.dialog} ${styles[size]}`}
        ref={dialogRef}
        role={role}
        tabIndex={-1}
      >
        <div className={styles.header}>
          <div className={styles.heading}>
            <h2 className={styles.title} id={titleId}>
              {title}
            </h2>
            {description && (
              <p className={styles.description} id={descriptionId}>
                {description}
              </p>
            )}
          </div>
          {!hideCloseButton && (
            <Button aria-label="Cerrar" className={styles.close} onClick={onClose} size="sm" variant="ghost">
              <CloseIcon size={18} />
            </Button>
          )}
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
