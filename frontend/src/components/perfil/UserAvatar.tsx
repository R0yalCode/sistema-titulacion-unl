import { useState, type CSSProperties } from 'react'
import { iniciales } from '@/components/layout/nombreVisible'
import { UserIcon } from '@/components/ui/icons'
import { buscarAccesorio, type AccesorioId } from '@/lib/accesorios'
import styles from './UserAvatar.module.css'

export type TamanoAvatar = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/** Lado del avatar en píxeles por tamaño. */
export const LADO_AVATAR: Record<TamanoAvatar, number> = { xs: 28, sm: 34, md: 44, lg: 72, xl: 128 }

export type UserAvatarProps = {
  /** Nombre visible: iniciales de respaldo y texto accesible. */
  nombre: string
  /** URL de la fotografía (URL de objeto ya autenticada) o `null` si no hay. */
  fotoUrl?: string | null
  accesorio?: AccesorioId | null
  tamano?: TamanoAvatar
  /**
   * Decorativo cuando el nombre ya se lee junto al avatar (p. ej. en el menú):
   * se oculta a los lectores de pantalla para no repetirlo.
   */
  decorativo?: boolean
  className?: string
}

/**
 * Avatar global (P2): fotografía circular con el accesorio superpuesto y,
 * si no hay foto o no se puede cargar, las iniciales (o un icono). Toda la
 * composición vive aquí: las vistas solo pasan los datos.
 *
 * El accesorio se coloca con porcentajes del lado (catálogo), así que
 * encaja igual en cualquier tamaño y nunca deforma la fotografía. Puede
 * sobresalir por encima del círculo: el contenedor debe dejarle sitio.
 */
export function UserAvatar({
  nombre,
  fotoUrl = null,
  accesorio = null,
  tamano = 'md',
  decorativo = false,
  className,
}: UserAvatarProps) {
  // Foto que no se pudo cargar: se recuerda por URL (otra URL vuelve a intentarlo).
  const [fallida, setFallida] = useState<string | null>(null)
  const mostrarFoto = Boolean(fotoUrl) && fallida !== fotoUrl
  const datosAccesorio = buscarAccesorio(accesorio)
  const letras = iniciales(nombre)
  const lado = LADO_AVATAR[tamano]

  const descripcion = [
    mostrarFoto ? `Fotografía de perfil de ${nombre}` : `Avatar de ${nombre}`,
    datosAccesorio ? `con accesorio ${datosAccesorio.nombre}` : null,
  ]
    .filter(Boolean)
    .join(' ')

  const estiloAccesorio: CSSProperties | undefined = datosAccesorio
    ? {
        left: `${datosAccesorio.posicion.left}%`,
        top: `${datosAccesorio.posicion.top}%`,
        width: `${datosAccesorio.posicion.width}%`,
        transform: datosAccesorio.posicion.rotate ? `rotate(${datosAccesorio.posicion.rotate}deg)` : undefined,
      }
    : undefined

  return (
    <span
      aria-hidden={decorativo || undefined}
      aria-label={decorativo ? undefined : descripcion}
      className={[styles.avatar, styles[tamano], className].filter(Boolean).join(' ')}
      data-accesorio={datosAccesorio?.id}
      role={decorativo ? undefined : 'img'}
      style={{ width: lado, height: lado }}
    >
      <span className={styles.circulo}>
        {mostrarFoto ? (
          <img
            alt=""
            className={styles.foto}
            decoding="async"
            draggable={false}
            onError={() => setFallida(fotoUrl)}
            src={fotoUrl ?? undefined}
          />
        ) : letras ? (
          <span className={styles.iniciales}>{letras}</span>
        ) : (
          <UserIcon size={Math.round(lado * 0.5)} />
        )}
      </span>
      {datosAccesorio && <img alt="" className={styles.accesorio} draggable={false} src={datosAccesorio.src} style={estiloAccesorio} />}
    </span>
  )
}
