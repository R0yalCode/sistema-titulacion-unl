import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  buscarDestinatarios,
  enviarMensaje,
  getConversacion,
  listMensajes,
  marcarMensaje,
  responderMensaje,
  type Carpeta,
  type Mensaje,
  type MensajeNuevo,
  type MensajeResumen,
  type Participante,
} from '@/api/endpoints/mensajes'
import type { ApiRequestError } from '@/api/errors'
import type { Paginated } from '@/api/types/api'
import { NOTIFICACIONES_QUERY_KEY } from '@/features/dashboard'

const CLAVE = 'mensajes'
/** Igual que las notificaciones: un mensaje nuevo aparece sin recargar. */
const ACTUALIZACION_MS = 30_000

export function useMensajes(carpeta: Carpeta, page: number) {
  return useQuery<Paginated<MensajeResumen>, ApiRequestError>({
    queryKey: [CLAVE, carpeta, page],
    queryFn: () => listMensajes(carpeta, page),
    placeholderData: (previa, consulta) => (consulta?.queryKey[1] === carpeta ? previa : undefined),
    refetchInterval: ACTUALIZACION_MS,
    staleTime: 0,
  })
}

export function useConversacion(id: string) {
  return useQuery<Mensaje[], ApiRequestError>({
    queryKey: [CLAVE, 'conversacion', id],
    queryFn: () => getConversacion(id),
    retry: false,
    refetchInterval: ACTUALIZACION_MS,
    staleTime: 0,
  })
}

export function useDestinatarios(busqueda: string) {
  return useQuery<Paginated<Participante>, ApiRequestError>({
    queryKey: [CLAVE, 'destinatarios', busqueda],
    queryFn: () => buscarDestinatarios(busqueda),
    placeholderData: keepPreviousData,
  })
}

function useRefrescar() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: [CLAVE] })
    void queryClient.invalidateQueries({ queryKey: [NOTIFICACIONES_QUERY_KEY] })
  }
}

export function useEnviarMensaje() {
  const onSuccess = useRefrescar()
  return useMutation<Mensaje, ApiRequestError, MensajeNuevo>({ mutationFn: enviarMensaje, onSuccess })
}

export function useResponderMensaje() {
  const onSuccess = useRefrescar()
  return useMutation<Mensaje, ApiRequestError, { id: string; cuerpo: string }>({
    mutationFn: ({ id, cuerpo }) => responderMensaje(id, cuerpo),
    onSuccess,
  })
}

export function useMarcarMensaje() {
  const onSuccess = useRefrescar()
  return useMutation<Mensaje, ApiRequestError, { id: string; leido: boolean }>({
    mutationFn: ({ id, leido }) => marcarMensaje(id, leido),
    onSuccess,
  })
}
