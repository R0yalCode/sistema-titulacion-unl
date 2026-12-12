import type { Paginated } from '../types/api'
import { request } from '../client'

/** Un usuario con el que se puede conversar: nombre y rol, sin correo ni cédula. */
export type Participante = { id: string; nombre: string; roles: string[] }

export type MensajeResumen = {
  id: string
  conversacion: string
  remitente: Participante
  destinatario: Participante
  /** Lo envió el usuario autenticado. */
  propio: boolean
  asunto: string
  enviado_en: string
  /** `null` mientras el destinatario lo tenga pendiente. */
  leido_en: string | null
}

export type Mensaje = MensajeResumen & { cuerpo: string }

export type Carpeta = 'recibidos' | 'enviados'

const RUTA = '/api/v1/mensajes/'

/** Solo devuelve mensajes propios: el servidor responde 404 por cualquier otro. */
export function listMensajes(carpeta: Carpeta, page: number): Promise<Paginated<MensajeResumen>> {
  return request(`${RUTA}?${new URLSearchParams({ carpeta, page: String(page) })}`)
}

/** Historial completo, del más antiguo al último. */
export function getConversacion(id: string): Promise<Mensaje[]> {
  return request(`${RUTA}${id}/conversacion/`)
}

/** Usuarios activos, por nombre y apellido (sin distinguir tildes). */
export function buscarDestinatarios(q: string): Promise<Paginated<Participante>> {
  return request(`${RUTA}destinatarios/?${new URLSearchParams({ q })}`)
}

export type MensajeNuevo = { destinatario: string; asunto: string; cuerpo: string }

export function enviarMensaje(body: MensajeNuevo): Promise<Mensaje> {
  return request(RUTA, { method: 'POST', body })
}

export function responderMensaje(id: string, cuerpo: string): Promise<Mensaje> {
  return request(`${RUTA}${id}/responder/`, { method: 'POST', body: { cuerpo } })
}

/** Solo el destinatario cambia entre leído y pendiente. */
export function marcarMensaje(id: string, leido: boolean): Promise<Mensaje> {
  return request(`${RUTA}${id}/`, { method: 'PATCH', body: { leido } })
}
