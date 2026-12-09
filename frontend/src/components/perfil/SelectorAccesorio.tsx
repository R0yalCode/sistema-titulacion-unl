import { useId } from 'react'
import { ACCESORIOS, type AccesorioId } from '@/lib/accesorios'
import styles from './SelectorAccesorio.module.css'

export type SelectorAccesorioProps = {
  /** `null` = sin accesorio. */
  valor: AccesorioId | null
  onCambiar: (accesorio: AccesorioId | null) => void
  deshabilitado?: boolean
  /** Texto que explica por qué está deshabilitado. */
  motivoDeshabilitado?: string
}

/**
 * Selector de accesorio temático (P5): grupo de opciones con «Sin
 * accesorio» y los diez del catálogo. Usa radios nativos (flechas para
 * moverse, espacio para elegir) y muestra cada accesorio en miniatura. El
 * cambio se refleja al instante en la vista previa del avatar; guardarlo es
 * una acción aparte.
 */
export function SelectorAccesorio({ valor, onCambiar, deshabilitado = false, motivoDeshabilitado }: SelectorAccesorioProps) {
  const nombre = useId()
  const ayudaId = useId()
  const opciones: { id: AccesorioId | null; nombre: string; src: string | null }[] = [
    { id: null, nombre: 'Sin accesorio', src: null },
    ...ACCESORIOS.map((accesorio) => ({ id: accesorio.id, nombre: accesorio.nombre, src: accesorio.src })),
  ]

  return (
    <fieldset
      aria-describedby={deshabilitado && motivoDeshabilitado ? ayudaId : undefined}
      className={styles.grupo}
      disabled={deshabilitado}
    >
      <legend className={styles.leyenda}>Accesorio temático</legend>
      {deshabilitado && motivoDeshabilitado && (
        <p className={styles.ayuda} id={ayudaId}>
          {motivoDeshabilitado}
        </p>
      )}
      <div className={styles.opciones}>
        {opciones.map((opcion) => {
          const elegido = opcion.id === valor
          return (
            <label className={[styles.opcion, elegido && styles.elegida].filter(Boolean).join(' ')} key={opcion.id ?? 'ninguno'}>
              <input
                checked={elegido}
                className={styles.radio}
                name={nombre}
                onChange={() => onCambiar(opcion.id)}
                type="radio"
                value={opcion.id ?? ''}
              />
              <span aria-hidden="true" className={styles.miniatura}>
                {opcion.src ? <img alt="" src={opcion.src} /> : <span className={styles.ninguno} />}
              </span>
              <span className={styles.nombre}>{opcion.nombre}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
