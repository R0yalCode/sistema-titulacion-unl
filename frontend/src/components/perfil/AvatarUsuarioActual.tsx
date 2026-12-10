import { useContext } from 'react'
import { AuthContext } from '@/auth/AuthContext'
import { useFotoPerfil, usePerfil } from '@/features/perfil'
import { UserAvatar, type TamanoAvatar } from './UserAvatar'

export type AvatarUsuarioActualProps = {
  /** Nombre visible ya resuelto por la vista (useNombreVisible o el perfil). */
  nombre: string
  tamano?: TamanoAvatar
  decorativo?: boolean
  className?: string
}

/**
 * Avatar del usuario autenticado (P6), conectado a la caché del perfil: al
 * guardar una foto o un accesorio cambia en todas las vistas sin cerrar
 * sesión. Solo muestra la fotografía y el accesorio **propios**: el backend
 * no expone los de otras personas. Si la personalización no está disponible
 * (404) o falla, quedan las iniciales sin accesorio.
 */
export function AvatarUsuarioActual({ nombre, tamano = 'md', decorativo = false, className }: AvatarUsuarioActualProps) {
  const auth = useContext(AuthContext)
  const perfil = usePerfil(Boolean(auth?.isAuthenticated))
  const datos = perfil.disponibilidad === 'disponible' ? perfil.data : undefined
  const foto = useFotoPerfil(datos)

  return (
    <UserAvatar
      accesorio={datos?.accesorio ?? null}
      className={className}
      decorativo={decorativo}
      fotoUrl={datos?.foto ? (foto.data ?? null) : null}
      nombre={nombre}
      tamano={tamano}
    />
  )
}
