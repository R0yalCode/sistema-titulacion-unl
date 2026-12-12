import { buscarBanner, type BannerId } from '@/lib/banners'
import styles from './BannerPerfil.module.css'

export type BannerPerfilProps = {
  banner: BannerId | null
  className?: string
}

/**
 * Banner de «Mi perfil» (N3): degradado institucional y, si se eligió, su
 * decoración. Es decorativo (no aporta datos), así que no se anuncia. La
 * altura la fija quien lo usa; la decoración se ajusta a ella sin deformarse.
 */
export function BannerPerfil({ banner, className }: BannerPerfilProps) {
  const datos = buscarBanner(banner)
  return (
    <span aria-hidden="true" className={[styles.banner, className].filter(Boolean).join(' ')} data-banner={datos?.id}>
      {datos && <img alt="" className={styles.decoracion} draggable={false} src={datos.src} />}
    </span>
  )
}
