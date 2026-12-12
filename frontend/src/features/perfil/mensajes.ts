import type { ApiRequestError } from '@/api/errors'
import { presentApiError } from '@/lib/apiErrorPresentation'

export const AVISO_PERSONALIZACION_NO_DISPONIBLE =
  'La personalización del perfil todavía no está disponible en este servidor.'

/** 400: el mensaje exacto del servidor (p. ej. por qué se rechazó la foto). */
export function mensajeError(error: ApiRequestError): string {
  return error.error.status === 400 ? error.error.message : presentApiError(error).description
}
