import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { validatePdfFile } from '@/lib/files'
import { Button } from './Button'
import { FileShredder } from './FileShredder'
import { FileUploadProgress, type UploadStatus } from './FileUploadProgress'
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
}

export function FileUpload({
  label,
  hint,
  onFileSelected,
  onInvalidFile,
  onFileRemoved,
  uploadState,
}: FileUploadProps) {
  const inputId = useId()
  const errorId = `${inputId}-error`
  const inputRef = useRef<HTMLInputElement>(null)
  const dropzoneRef = useRef<HTMLDivElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [removing, setRemoving] = useState(false)
  const focusAfterRemove = useRef(false)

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
    // Un solo borrado a la vez: los clics repetidos se ignoran.
    if (removing || !canRemove) {
      return
    }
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

  return (
    <div className={styles.field}>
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
    </div>
  )
}
