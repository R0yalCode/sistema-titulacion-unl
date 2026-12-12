import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { OpcionesSubida } from '@/api/client'
import { ApiRequestError } from '@/api/errors'
import {
  getFotoPerfil,
  getPerfil,
  personalizarPerfil,
  quitarFotoPerfil,
  subirFotoPerfil,
  type CambiosPersonalizacion,
  type PerfilUsuario,
} from '@/api/endpoints/perfil'

export const CLAVE_PERFIL = ['perfil'] as const

/**
 * - `disponible`: el servidor ofrece la personalización.
 * - `no_disponible`: el endpoint responde 404 (servidor sin desplegar P4).
 *   Se muestran los datos de la sesión y no se ofrece guardar nada.
 * - `error`: cualquier otro fallo (401, 403, 500, red), que no se oculta.
 */
export type DisponibilidadPerfil = 'cargando' | 'disponible' | 'no_disponible' | 'error'

export function esPerfilNoDisponible(error: unknown): boolean {
  return error instanceof ApiRequestError && error.error.status === 404
}

export function usePerfil(enabled = true) {
  const query = useQuery<PerfilUsuario, ApiRequestError>({
    queryKey: CLAVE_PERFIL,
    queryFn: getPerfil,
    enabled,
    staleTime: 5 * 60_000,
    // Un 4xx (404 incluido) no mejora reintentando; un fallo de red o 5xx, una vez.
    retry: (intentos, error) => intentos < 1 && (error.error.status === 0 || error.error.status >= 500),
  })
  let disponibilidad: DisponibilidadPerfil = 'cargando'
  if (query.isSuccess) {
    disponibilidad = 'disponible'
  } else if (query.isError) {
    disponibilidad = esPerfilNoDisponible(query.error) ? 'no_disponible' : 'error'
  }
  return { ...query, disponibilidad }
}

// URL de objeto de la fotografía vigente. Solo existe la del usuario
// autenticado; la anterior se libera al cargar una versión nueva o al quitarla.
let urlVigente: string | null = null

function sustituirUrl(nueva: string | null) {
  if (urlVigente && urlVigente !== nueva) {
    URL.revokeObjectURL(urlVigente)
  }
  urlVigente = nueva
}

export function liberarFotoPerfil() {
  sustituirUrl(null)
}

/**
 * La fotografía del perfil como URL de objeto (petición autenticada). La
 * clave incluye la versión: tras guardar otra foto, todas las vistas cambian
 * sin cerrar sesión.
 */
export function useFotoPerfil(perfil: PerfilUsuario | undefined) {
  const foto = perfil?.foto ?? null
  return useQuery<string, ApiRequestError>({
    queryKey: [...CLAVE_PERFIL, 'foto', perfil?.id, foto?.version],
    queryFn: async ({ signal }) => {
      const blob = await getFotoPerfil(foto!.url, signal)
      const url = URL.createObjectURL(blob)
      sustituirUrl(url)
      return url
    },
    enabled: foto !== null,
    staleTime: Infinity,
    retry: false,
  })
}

function useActualizarPerfil() {
  const queryClient = useQueryClient()
  return (perfil: PerfilUsuario) => queryClient.setQueryData(CLAVE_PERFIL, perfil)
}

export function usePersonalizarPerfil() {
  const actualizar = useActualizarPerfil()
  return useMutation<PerfilUsuario, ApiRequestError, CambiosPersonalizacion>({
    mutationFn: personalizarPerfil,
    onSuccess: actualizar,
  })
}

export function useSubirFotoPerfil() {
  const actualizar = useActualizarPerfil()
  return useMutation<PerfilUsuario, ApiRequestError, { foto: File } & OpcionesSubida>({
    mutationFn: ({ foto, ...opciones }) => subirFotoPerfil(foto, opciones),
    onSuccess: actualizar,
  })
}

export function useQuitarFotoPerfil() {
  const actualizar = useActualizarPerfil()
  return useMutation<PerfilUsuario, ApiRequestError, void>({
    mutationFn: quitarFotoPerfil,
    onSuccess: (perfil) => {
      liberarFotoPerfil()
      actualizar(perfil)
    },
  })
}
