import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { PdfPreview } from '@/components/ui/PdfPreview'
import { DownloadIcon, EyeIcon } from '@/components/ui/icons'
import { fetchAuthenticatedFile, triggerBlobDownload } from '@/lib/download'
import { describeAccionError } from './errors'
import styles from './AccionesDocumento.module.css'

type AccionesDocumentoProps = {
  /** Ruta de la API que entrega el PDF (comprueba los permisos en cada petición). */
  ruta: string
  /** Nombre de archivo si el servidor no lo indica. */
  nombre: string
  /** Qué documento es: título del visor y texto accesible de los botones. */
  titulo: string
}

export function rutaDocumento(peticionId: string): string {
  return `/api/v1/peticiones/${peticionId}/documento/`
}

export function rutaResolucion(expedienteId: string, tipo: 'informe' | 'memorando'): string {
  return `/api/v1/expedientes/${expedienteId}/resoluciones/${tipo}/`
}

/**
 * Ver y descargar un PDF privado. El archivo se pide con la sesión del usuario
 * y se muestra desde memoria: nunca hay un enlace que funcione sin sesión.
 */
export function AccionesDocumento({ ruta, nombre, titulo }: AccionesDocumentoProps) {
  const [ocupado, setOcupado] = useState<'ver' | 'descargar' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [abierto, setAbierto] = useState<File | null>(null)

  async function obtener(accion: 'ver' | 'descargar') {
    setOcupado(accion)
    setError(null)
    try {
      const { blob, filename } = await fetchAuthenticatedFile(ruta, nombre)
      if (accion === 'descargar') {
        triggerBlobDownload(blob, filename)
      } else {
        setAbierto(new File([blob], filename, { type: 'application/pdf' }))
      }
    } catch (causa) {
      setError(describeAccionError(causa))
    } finally {
      setOcupado(null)
    }
  }

  return (
    <div className={styles.acciones}>
      <div className={styles.botones}>
        <Button
          aria-label={`Ver documento: ${titulo}`}
          disabled={ocupado !== null}
          loading={ocupado === 'ver'}
          size="sm"
          onClick={() => void obtener('ver')}
        >
          <EyeIcon size={16} />
          Ver
        </Button>
        <Button
          aria-label={`Descargar: ${titulo}`}
          disabled={ocupado !== null}
          loading={ocupado === 'descargar'}
          size="sm"
          variant="secondary"
          onClick={() => void obtener('descargar')}
        >
          <DownloadIcon size={16} />
          Descargar
        </Button>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <Modal open={abierto !== null} size="xl" title={titulo} onClose={() => setAbierto(null)}>
        {abierto && (
          <div className={styles.visor}>
            <PdfPreview ayudaError="Descárguelo para abrirlo en su equipo." file={abierto} />
            <div className={styles.pie}>
              <Button variant="secondary" onClick={() => triggerBlobDownload(abierto, abierto.name)}>
                <DownloadIcon size={16} />
                Descargar
              </Button>
              <Button onClick={() => setAbierto(null)}>Cerrar</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
