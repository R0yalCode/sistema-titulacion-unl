import type { ReactNode } from 'react'
import type { AccesorioId } from '@/lib/accesorios'
import type { BannerId } from '@/lib/banners'
import { BannerPerfil } from './BannerPerfil'
import { UserAvatar } from './UserAvatar'
import styles from './CabeceraPerfil.module.css'

export type CabeceraPerfilProps = {
  /** Nombre corto del avatar (iniciales y texto accesible, como en el menú). */
  nombre: string
  /** Nombre que se lee; por defecto, el corto. */
  nombreCompleto?: string | null
  /** Rol o roles, ya legibles. */
  rol: string
  correo?: string | null
  fotoUrl?: string | null
  accesorio?: AccesorioId | null
  banner?: BannerId | null
  accion?: ReactNode
  /** Vista previa del editor: más baja, en una columna y sin encabezado. */
  compacta?: boolean
}

/**
 * Identidad del usuario: banner, avatar superpuesto, nombre, rol y correo. La
 * usan la vista principal y la vista previa del editor, de modo que lo que se
 * previsualiza es exactamente lo que se verá al guardar.
 */
export function CabeceraPerfil({
  nombre,
  nombreCompleto,
  rol,
  correo,
  fotoUrl = null,
  accesorio = null,
  banner = null,
  accion,
  compacta = false,
}: CabeceraPerfilProps) {
  const Nombre = compacta ? 'p' : 'h2'
  return (
    <div className={[styles.cabecera, compacta && styles.compacta].filter(Boolean).join(' ')}>
      <BannerPerfil banner={banner} className={styles.banner} />
      <div className={styles.cuerpo}>
        <div className={styles.avatar}>
          <UserAvatar accesorio={accesorio} fotoUrl={fotoUrl} nombre={nombre} tamano="xl" />
        </div>
        <div className={styles.datos}>
          <Nombre className={styles.nombre}>{nombreCompleto || nombre}</Nombre>
          <p className={styles.rol}>{rol}</p>
          {correo && <p className={styles.correo}>{correo}</p>}
        </div>
        {accion && <div className={styles.accion}>{accion}</div>}
      </div>
    </div>
  )
}
