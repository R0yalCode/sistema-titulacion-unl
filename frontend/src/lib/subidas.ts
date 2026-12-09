import { useCallback, useState } from 'react'
import type { UploadProgress } from '@/api/client'
import type { UploadStatus } from '@/components/ui/FileUploadProgress'

/**
 * Pausa tras la respuesta 2xx para que la confirmación de subida sea visible
 * antes de cerrar el diálogo. Solo ocurre después de la respuesta real del
 * servidor: nunca adelanta un "completado".
 */
export const PAUSA_CONFIRMACION_MS = 650

export function esperarConfirmacion(ms: number = PAUSA_CONFIRMACION_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Porcentaje real de subida (`null` = desconocido) y su callback para el cliente HTTP. */
export function useProgresoSubida() {
  const [percent, setPercent] = useState<number | null>(0)
  const onProgress = useCallback((progreso: UploadProgress) => setPercent(progreso.percent), [])
  const reiniciar = useCallback(() => setPercent(0), [])
  return { percent, onProgress, reiniciar }
}

type EstadoMutacion = { isPending: boolean; isError: boolean; isSuccess: boolean }

/** Traduce el estado real de la mutación de subida al de FileUploadProgress. */
export function estadoSubida(
  mutacion: EstadoMutacion,
  completado = mutacion.isSuccess,
): UploadStatus {
  if (mutacion.isPending) {
    return 'cargando'
  }
  if (completado) {
    return 'completado'
  }
  if (mutacion.isError) {
    return 'error'
  }
  return 'pendiente'
}
