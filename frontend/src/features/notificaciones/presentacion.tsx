import type { ComponentType } from 'react'
import type { CategoriaAviso, NotificacionInterna, TipoAviso } from '@/api/endpoints/notificaciones'
import {
  AwardIcon,
  ClipboardCheckIcon,
  DocumentAlertIcon,
  InfoIcon,
  MailIcon,
  SearchIcon,
  SendIcon,
} from '@/components/ui/icons'

type Presentacion = {
  Icono: ComponentType<{ size?: number }>
  /** Qué es, en dos o tres palabras: acompaña siempre al color y al icono. */
  etiqueta: string
  /** Qué hace el enlace del aviso. */
  accion: string
}

/**
 * Cada tipo de aviso dice con un icono y un texto qué se espera del usuario. El
 * color lo pone la categoría (ver `ListaAvisos.module.css`):
 * azul = mensaje, ámbar = falta un documento, azul marino = tarea de revisión o
 * decisión, gris = solo información.
 */
const POR_TIPO: Record<TipoAviso, Presentacion> = {
  MENSAJE_RECIBIDO: { Icono: MailIcon, etiqueta: 'Mensaje', accion: 'Leer mensaje' },
  DOCUMENTO_PENDIENTE: { Icono: DocumentAlertIcon, etiqueta: 'Documento pendiente', accion: 'Cargar documentos' },
  DOCUMENTO_OBSERVADO: { Icono: DocumentAlertIcon, etiqueta: 'Corrección pendiente', accion: 'Corregir documento' },
  SOLICITUD_EMISION: { Icono: DocumentAlertIcon, etiqueta: 'Solicitud pendiente', accion: 'Atender solicitud' },
  ENVIAR_EXPEDIENTE: { Icono: SendIcon, etiqueta: 'Envío pendiente', accion: 'Enviar expediente' },
  INICIAR_VERIFICACION: { Icono: SearchIcon, etiqueta: 'Verificación pendiente', accion: 'Iniciar verificación' },
  REVISAR_REQUISITOS: { Icono: ClipboardCheckIcon, etiqueta: 'Revisión pendiente', accion: 'Revisar documentos' },
  EMITIR_INFORME: { Icono: ClipboardCheckIcon, etiqueta: 'Informe pendiente', accion: 'Elaborar informe' },
  DECLARAR_APTITUD: { Icono: AwardIcon, etiqueta: 'Declaratoria pendiente', accion: 'Revisar y declarar' },
  INFORMATIVA: { Icono: InfoIcon, etiqueta: 'Información', accion: 'Ver expediente' },
}

export function presentarAviso(aviso: NotificacionInterna): Presentacion {
  const presentacion = POR_TIPO[aviso.tipo] ?? POR_TIPO.INFORMATIVA
  return aviso.categoria === 'MENSAJE' && !aviso.leida
    ? { ...presentacion, etiqueta: 'Tienes un mensaje pendiente de revisar' }
    : presentacion
}

/** Mensajes sin leer y tareas sin atender: lo que sigue esperando al usuario. */
export function esperaRespuesta(aviso: NotificacionInterna): boolean {
  return aviso.pendiente || (aviso.categoria === 'MENSAJE' && !aviso.leida)
}

/** Dónde se atiende el aviso, según el portal del usuario. */
export function destinoAviso(aviso: NotificacionInterna, esEstudiante: boolean): string {
  if (aviso.mensaje_interno) {
    return `${esEstudiante ? '/estudiante' : ''}/mensajes/${aviso.mensaje_interno}`
  }
  if (aviso.categoria === 'DOCUMENTO') {
    // Con la petición, la pantalla abre directamente el formulario de carga.
    const peticion = aviso.pendiente && aviso.peticion ? `?atender=${aviso.peticion}` : ''
    return `/expedientes/${aviso.expediente}/peticiones${peticion}`
  }
  return esEstudiante ? `/expedientes/${aviso.expediente}` : `/bandeja/${aviso.expediente}`
}

export type FiltroAvisos = 'todas' | 'pendientes' | CategoriaAviso

export function filtrarAvisos(avisos: NotificacionInterna[], filtro: FiltroAvisos): NotificacionInterna[] {
  if (filtro === 'todas') {
    return avisos
  }
  return avisos.filter((aviso) => (filtro === 'pendientes' ? esperaRespuesta(aviso) : aviso.categoria === filtro))
}
