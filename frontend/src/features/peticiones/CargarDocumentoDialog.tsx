import { useState } from 'react'
import type { PeticionDetalle } from '@/api/endpoints/expedientes'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { FileUpload } from '@/components/ui/FileUpload'
import type { UploadStatus } from '@/components/ui/FileUploadProgress'
import { puedeEnviarseDocumento } from '@/lib/revisionDocumento'
import { Modal } from '@/components/ui/Modal'
import styles from './PeticionDialog.module.css'

type CargarDocumentoDialogProps = {
  peticion: PeticionDetalle | null
  submitting: boolean
  error: string | null
  /** Porcentaje real enviado (`null` = desconocido), desde `uploadWithProgress`. */
  uploadPercent?: number | null
  /** El servidor ya respondió 2xx: se muestra la confirmación antes de cerrar. */
  completed?: boolean
  onClose: () => void
  onConfirm: (peticion: PeticionDetalle, archivo: File) => void
}

/**
 * FE-T503: carga de un PDF validado en el cliente (`lib/files`: extensión,
 * MIME, tamaño ≤ 10 MB y magic bytes). Un archivo inválido nunca se envía.
 * El progreso mostrado es el real de `uploadWithProgress` (XMLHttpRequest);
 * "completado" solo llega con la respuesta 201 del servidor.
 */
export function CargarDocumentoDialog({
  peticion,
  submitting,
  error,
  uploadPercent,
  completed = false,
  onClose,
  onConfirm,
}: CargarDocumentoDialogProps) {
  const [archivo, setArchivo] = useState<File | null>(null)
  // Archivo revisado y confirmado por el usuario (mismo objeto File).
  const [archivoConfirmado, setArchivoConfirmado] = useState<File | null>(null)
  const confirmado = puedeEnviarseDocumento(archivo, archivoConfirmado)
  const corrige = Boolean(peticion?.observacion)
  // El error del servidor pertenece al archivo enviado, no a uno elegido después.
  const [enviado, setEnviado] = useState<File | null>(null)
  const errorDelArchivo = error !== null && archivo !== null && archivo === enviado
  let status: UploadStatus = 'pendiente'
  if (submitting) {
    status = 'cargando'
  } else if (completed) {
    status = 'completado'
  } else if (errorDelArchivo) {
    status = 'error'
  }

  function enviar() {
    // También en el flujo de envío: sin revisión confirmada del archivo exacto no se envía.
    if (!peticion || !archivo || submitting || !puedeEnviarseDocumento(archivo, archivoConfirmado)) {
      return
    }
    setEnviado(archivo)
    onConfirm(peticion, archivo)
  }

  return (
    <Modal onClose={onClose} open={peticion !== null} size="xl" title={corrige ? 'Corregir documento' : 'Cargar documento'}>
      {peticion && (
        <div className={styles.body}>
          <p>
            {corrige ? 'Versión corregida del requisito ' : 'Documento para el requisito '}
            <strong>{peticion.requisito_nombre}</strong>.{' '}
            {corrige
              ? 'Al enviarla, el expediente vuelve a verificación.'
              : 'Si ya existe un documento, se registrará como una nueva versión vigente.'}
          </p>
          {peticion.observacion && (
            <Alert title="Qué hay que corregir" variant="warning">
              {peticion.observacion.motivo}
            </Alert>
          )}
          <FileUpload
            hint="Solo archivos PDF de hasta 10 MB."
            label="Documento PDF"
            onFileRemoved={() => setArchivo(null)}
            onFileSelected={setArchivo}
            onInvalidFile={() => setArchivo(null)}
            onReviewChange={setArchivoConfirmado}
            requireReview
            uploadState={{
              status,
              percent: uploadPercent,
              errorMessage: errorDelArchivo ? (error ?? undefined) : undefined,
              onRetry: enviar,
            }}
          />
          {/* Con un archivo elegido, el error se muestra en su tarjeta (con "Reintentar"). */}
          {error && !archivo && !enviado && <Alert variant="danger">{error}</Alert>}
          <div className={styles.actions}>
            <Button
              disabled={!confirmado || completed}
              loading={submitting}
              onClick={enviar}
            >
              {submitting ? 'Subiendo…' : corrige ? 'Enviar corrección' : 'Cargar documento'}
            </Button>
            <Button disabled={submitting} variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
