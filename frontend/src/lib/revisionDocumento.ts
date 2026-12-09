import { useCallback, useState } from 'react'
import type { EstadoVistaPrevia } from '@/components/ui/PdfPreview'

/**
 * Revisión obligatoria antes del envío. La revisión y la confirmación se
 * guardan **ligadas al objeto `File` concreto**: si el usuario elige otro
 * archivo (aunque tenga el mismo nombre), quita el actual o el visor falla,
 * ambas dejan de valer sin necesidad de efectos ni de "limpiar" estados
 * anteriores, y no hay forma de reutilizar una confirmación previa.
 */
export function useRevisionDocumento(archivo: File | null) {
  const [previsualizado, setPrevisualizado] = useState<File | null>(null)
  const [confirmadoPara, setConfirmadoPara] = useState<File | null>(null)

  const vistaPreviaLista = archivo !== null && previsualizado === archivo
  const confirmado = vistaPreviaLista && confirmadoPara === archivo

  const registrarVistaPrevia = useCallback((file: File, estado: EstadoVistaPrevia) => {
    if (estado === 'lista') {
      setPrevisualizado(file)
      return
    }
    // Cargando de nuevo o con error: no hay revisión válida de ese archivo.
    setPrevisualizado((actual) => (actual === file ? null : actual))
    setConfirmadoPara((actual) => (actual === file ? null : actual))
  }, [])

  const confirmar = useCallback(
    (marcado: boolean) => {
      setConfirmadoPara(marcado && archivo !== null && previsualizado === archivo ? archivo : null)
    },
    [archivo, previsualizado],
  )

  return {
    vistaPreviaLista,
    confirmado,
    confirmadoPara: confirmado ? archivo : null,
    registrarVistaPrevia,
    confirmar,
  }
}

/** Comprobación del flujo de envío: solo pasa el archivo exacto que se confirmó. */
export function puedeEnviarseDocumento(
  archivo: File | null,
  confirmadoPara: File | null,
): archivo is File {
  return archivo !== null && confirmadoPara === archivo
}
