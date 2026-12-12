import { ACCESORIOS, type AccesorioId } from '@/lib/accesorios'
import styles from './SelectorAccesorio.module.css'
import { SelectorVisual } from './SelectorVisual'
import { UserAvatar } from './UserAvatar'

export type SelectorAccesorioProps = {
  /** `null` = sin accesorio. */
  valor: AccesorioId | null
  onCambiar: (accesorio: AccesorioId | null) => void
  /** Avatar en edición: cada tarjeta muestra cómo quedaría. */
  nombre: string
  fotoUrl?: string | null
  deshabilitado?: boolean
}

/** Accesorio del avatar: «Sin accesorio» o «Graduación», sobre el avatar real del usuario. */
export function SelectorAccesorio({ valor, onCambiar, nombre, fotoUrl = null, deshabilitado }: SelectorAccesorioProps) {
  const opciones = [{ id: null, nombre: 'Sin accesorio' }, ...ACCESORIOS]
  return (
    <SelectorVisual
      deshabilitado={deshabilitado}
      leyenda="Accesorio del avatar"
      onCambiar={onCambiar}
      opciones={opciones.map((opcion) => ({
        id: opcion.id,
        nombre: opcion.nombre,
        vistaPrevia: (
          <span className={styles.escenario}>
            <UserAvatar accesorio={opcion.id} decorativo fotoUrl={fotoUrl} nombre={nombre} tamano="lg" />
          </span>
        ),
      }))}
      valor={valor}
    />
  )
}
