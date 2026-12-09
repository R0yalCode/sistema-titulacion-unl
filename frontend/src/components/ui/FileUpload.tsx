import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react'
import { validatePdfFile } from '@/lib/files'
import { useRevisionDocumento } from '@/lib/revisionDocumento'
import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'
import { ConfirmacionRevision } from './ConfirmacionRevision'
import { FileShredder } from './FileShredder'
import { FileTypeIcon } from './FileTypeIcon'
import { FileUploadProgress, type UploadStatus } from './FileUploadProgress'
import { PdfPreview } from './PdfPreview'
import styles from './FileUpload.module.css'

/** Estado real de la subida del archivo elegido, controlado por el consumidor. */
export type FileUploadState = {
  status: UploadStatus
  percent?: number | null
  errorMessage?: string
  onRetry?: () => void
}

export type FileUploadProps = {
  label: string
  hint?: string
  onFileSelected: (file: File) => void
  /** Se invoca cuando el archivo elegido no supera la validación, para que el consumidor descarte uno previo. */
  onInvalidFile?: (message: string) => void
  /**
   * Se invoca cuando el usuario quita el archivo elegido (tras la animación de
   * trituradora). El consumidor debe descartarlo para que no se envíe. Sin
   * este callback no se ofrece "Quitar archivo".
   */
  onFileRemoved?: () => void
  /** Progreso real de la subida; sin él, el archivo elegido se muestra como pendiente. */
  uploadState?: FileUploadState
  /**
   * Exige revisar el documento antes del envío: vista previa local, aviso
   * institucional y casilla de confirmación (sin marcar por defecto).
   */
  requireReview?: boolean
  /**
   * Con `requireReview`: recibe el archivo confirmado (el mismo objeto `File`)
   * o `null` cuando no hay confirmación válida. El consumidor solo debe enviar
   * si coincide con el archivo elegido (`puedeEnviarseDocumento`).
   */
  onReviewChange?: (archivoConfirmado: File | null) => void
  /**
   * Campos complementarios del formulario (p. ej. el número de memorando en
   * V-08). Se muestran en la columna de carga, bajo el archivo elegido, para
   * dejar la columna de revisión solo al documento, el aviso y la casilla.
   */
  children?: ReactNode
}

export function FileUpload({
  label,
  hint,
  onFileSelected,
  onInvalidFile,
  onFileRemoved,
  uploadState,
  requireReview = false,
  onReviewChange,
  children,
}: FileUploadProps) {
  const inputId = useId()
  const errorId = `${inputId}-error`
  const revisionTituloId = `${inputId}-revision`
  const inputRef = useRef<HTMLInputElement>(null)
  const dropzoneRef = useRef<HTMLDivElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [removing, setRemoving] = useState(false)
  // Diálogo "¿Desea quitar este archivo?" abierto: nada se retira sin el "Sí".
  const [confirmandoQuitar, setConfirmandoQuitar] = useState(false)
  const focusAfterRemove = useRef(false)
  // Vista previa abierta por defecto para cada archivo nuevo; se recuerda si se cerró.
  const [previewCerradaPara, setPreviewCerradaPara] = useState<File | null>(null)
  const revision = useRevisionDocumento(requireReview ? selectedFile : null)
  const archivoConfirmado = revision.confirmadoPara
  const onReviewChangeRef = useRef(onReviewChange)
  useEffect(() => {
    onReviewChangeRef.current = onReviewChange
  }, [onReviewChange])
  useEffect(() => {
    onReviewChangeRef.current?.(archivoConfirmado)
  }, [archivoConfirmado])

  const status: UploadStatus = uploadState?.status ?? 'pendiente'
  const busy = status === 'cargando' || removing
  // Solo se quita lo que todavía no está subido: un archivo en curso o ya
  // aceptado por el servidor no se "deshace" desde aquí.
  const canRemove = Boolean(onFileRemoved) && (status === 'pendiente' || status === 'error')

  async function handleFile(file: File) {
    if (busy) {
      return
    }
    const result = await validatePdfFile(file)

    if (!result.valid) {
      setError(result.message)
      setSelectedFile(null)
      onInvalidFile?.(result.message)
      return
    }

    setError(null)
    setSelectedFile(file)
    onFileSelected(file)
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) {
      void handleFile(file)
    }
    event.target.value = ''
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragOver(false)
    const file = event.dataTransfer.files[0]
    if (file) {
      void handleFile(file)
    }
  }

  function handleRemove() {
    // "Quitar archivo" solo abre la confirmación; los clics repetidos se ignoran.
    if (removing || !canRemove) {
      return
    }
    setConfirmandoQuitar(true)
  }

  function confirmarQuitar() {
    setConfirmandoQuitar(false)
    // El estado pudo cambiar con el diálogo abierto (p. ej. envío en curso).
    if (removing || !canRemove) {
      return
    }
    // Tras el "Sí": trituradora y, al terminar, el archivo sale del formulario.
    setRemoving(true)
  }

  function handleShredded() {
    focusAfterRemove.current = true
    setRemoving(false)
    setSelectedFile(null)
    onFileRemoved?.()
  }

  // "Quitar archivo" desaparece: el foco vuelve al botón de selección, una vez
  // re-habilitado (un botón deshabilitado no puede recibir el foco).
  useEffect(() => {
    if (!removing && focusAfterRemove.current) {
      focusAfterRemove.current = false
      dropzoneRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
    }
  }, [removing])

  // Con revisión obligatoria, la carga y la revisión se disponen en dos
  // columnas (una sola en anchos estrechos). Tras la respuesta 2xx del
  // servidor ya no hay nada que revisar: queda solo la columna de carga.
  const conRevision = requireReview && status !== 'completado'
  const archivoEnRevision = selectedFile && !error && !removing ? selectedFile : null

  const carga = (
    <div className={styles.carga}>
      <span className={styles.label} id={`${inputId}-label`}>
        {label}
      </span>
      {hint && <p className={styles.hint}>{hint}</p>}
      <div
        className={[styles.dropzone, isDragOver && styles.dropzoneActive].filter(Boolean).join(' ')}
        onDragLeave={() => setIsDragOver(false)}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragOver(true)
        }}
        onDrop={handleDrop}
        ref={dropzoneRef}
      >
        <p>Arrastre un archivo PDF aquí o</p>
        <Button
          aria-describedby={error ? errorId : undefined}
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          size="sm"
          variant="secondary"
        >
          Seleccionar archivo
        </Button>
        <input
          accept="application/pdf,.pdf"
          aria-hidden="true"
          className="sr-only"
          id={inputId}
          onChange={handleInputChange}
          ref={inputRef}
          tabIndex={-1}
          type="file"
        />
      </div>
      {selectedFile &&
        !error &&
        (removing ? (
          <FileShredder fileName={selectedFile.name} onComplete={handleShredded} />
        ) : (
          <FileUploadProgress
            actions={
              canRemove ? (
                <Button onClick={handleRemove} size="sm" variant="ghost">
                  Quitar archivo
                </Button>
              ) : undefined
            }
            errorMessage={uploadState?.errorMessage}
            fileName={selectedFile.name}
            fileSize={selectedFile.size}
            onRetry={uploadState?.onRetry}
            percent={uploadState?.percent}
            status={status}
          />
        ))}
      {error && (
        <p className={styles.error} id={errorId} role="alert">
          {error}
        </p>
      )}
      {children}
      <ConfirmDialog
        cancelLabel="No, conservar archivo"
        confirmLabel="Sí, quitar archivo"
        description="El documento seleccionado se retirará del formulario y tendrá que cargarlo nuevamente si desea continuar."
        neutralCancel
        onCancel={() => setConfirmandoQuitar(false)}
        onConfirm={confirmarQuitar}
        open={confirmandoQuitar && Boolean(selectedFile)}
        title="¿Desea quitar este archivo?"
        tone="danger"
      />
    </div>
  )

  // Estructura estable (misma jerarquía con y sin revisión): cambiar de
  // disposición no debe volver a montar la tarjeta del archivo.
  return (
    <div className={[styles.field, requireReview && styles.conRevision].filter(Boolean).join(' ')}>
      <div className={conRevision ? styles.rejilla : styles.columnaUnica}>
        {carga}
        {conRevision && (
          <div aria-labelledby={revisionTituloId} className={styles.revision} role="group">
            <span className={styles.label} id={revisionTituloId}>
              Vista previa del documento
            </span>
            {/* Anuncia a los lectores de pantalla cuándo puede confirmarse la revisión. */}
            <p aria-live="polite" className="sr-only">
              {archivoEnRevision && revision.vistaPreviaLista && !revision.confirmado
                ? 'Vista previa lista. Revise el documento y marque la confirmación para habilitar el envío.'
                : ''}
            </p>
            {archivoEnRevision ? (
              status !== 'cargando' &&
              (previewCerradaPara === archivoEnRevision ? (
                <div className={styles.previaCerrada}>
                  <p>La vista previa está cerrada.</p>
                  <Button onClick={() => setPreviewCerradaPara(null)} size="sm" variant="secondary">
                    Ver vista previa
                  </Button>
                </div>
              ) : (
                <PdfPreview
                  file={archivoEnRevision}
                  onClose={() => setPreviewCerradaPara(archivoEnRevision)}
                  onEstadoChange={(estado) => {
                    // Reabrir la vista previa no anula una revisión ya hecha;
                    // un fallo del visor sí.
                    if (estado !== 'cargando') {
                      revision.registrarVistaPrevia(archivoEnRevision, estado)
                    }
                  }}
                />
              ))
            ) : (
              <div className={styles.vacio}>
                <FileTypeIcon className={styles.vacioIcono} fileName="documento.pdf" size={56} />
                <p className={styles.vacioTitulo}>Todavía no ha seleccionado un documento</p>
                <p className={styles.vacioTexto}>
                  La vista previa aparecerá aquí cuando elija un PDF válido.
                </p>
              </div>
            )}
            {/* Fija al pie de la vista en dos columnas: siempre a la vista durante la revisión. */}
            <div className={styles.confirmacionFija}>
              <ConfirmacionRevision
                checked={revision.confirmado}
                disabled={busy || !revision.vistaPreviaLista}
                motivoDeshabilitado={
                  busy
                    ? 'El documento se está enviando.'
                    : archivoEnRevision
                      ? 'Disponible cuando la vista previa del documento se muestre correctamente.'
                      : 'Seleccione un documento PDF para habilitar la confirmación.'
                }
                onChange={revision.confirmar}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
