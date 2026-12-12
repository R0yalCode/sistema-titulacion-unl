import { BANNERS, type BannerId } from '@/lib/banners'
import { BannerPerfil } from './BannerPerfil'
import styles from './SelectorBanner.module.css'
import { SelectorVisual } from './SelectorVisual'

export type SelectorBannerProps = {
  /** `null` = sin accesorio. */
  valor: BannerId | null
  onCambiar: (banner: BannerId | null) => void
  deshabilitado?: boolean
}

/** Banner del perfil: «Sin accesorio» o «Graduación», con su resultado en miniatura. */
export function SelectorBanner({ valor, onCambiar, deshabilitado }: SelectorBannerProps) {
  return (
    <SelectorVisual
      deshabilitado={deshabilitado}
      leyenda="Banner del perfil"
      onCambiar={onCambiar}
      opciones={[{ id: null, nombre: 'Sin accesorio' }, ...BANNERS].map((opcion) => ({
        id: opcion.id,
        nombre: opcion.nombre,
        vistaPrevia: <BannerPerfil banner={opcion.id} className={styles.miniatura} />,
      }))}
      valor={valor}
    />
  )
}
