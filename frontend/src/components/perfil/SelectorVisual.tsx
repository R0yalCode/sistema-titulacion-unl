import { useId, type ReactNode } from 'react'
import { CheckIcon } from '@/components/ui/icons'
import styles from './SelectorVisual.module.css'

export type OpcionVisual<T extends string> = {
  /** `null` = sin accesorio. */
  id: T | null
  nombre: string
  /** Resultado que se obtendría al elegirla (decorativo: el nombre es el texto). */
  vistaPrevia: ReactNode
}

export type SelectorVisualProps<T extends string> = {
  leyenda: string
  opciones: OpcionVisual<T>[]
  valor: T | null
  onCambiar: (valor: T | null) => void
  deshabilitado?: boolean
}

/**
 * Elección entre tarjetas con vista previa (N2). Son radios nativos: flechas
 * para moverse, espacio para elegir. La marca de verificación acompaña al
 * color para que la selección no dependa solo de él. Elegir no guarda nada.
 */
export function SelectorVisual<T extends string>({
  leyenda,
  opciones,
  valor,
  onCambiar,
  deshabilitado = false,
}: SelectorVisualProps<T>) {
  const grupo = useId()
  return (
    <fieldset className={styles.grupo} disabled={deshabilitado}>
      <legend className="sr-only">{leyenda}</legend>
      <div className={styles.opciones}>
        {opciones.map((opcion) => {
          const elegida = opcion.id === valor
          return (
            <label
              className={[styles.opcion, elegida && styles.elegida].filter(Boolean).join(' ')}
              key={opcion.id ?? 'ninguno'}
            >
              <input
                checked={elegida}
                className={styles.radio}
                name={grupo}
                onChange={() => onCambiar(opcion.id)}
                type="radio"
                value={opcion.id ?? ''}
              />
              <span aria-hidden="true" className={styles.previa}>
                {opcion.vistaPrevia}
              </span>
              <span className={styles.pie}>
                <span>{opcion.nombre}</span>
                <span aria-hidden="true" className={styles.marca}>
                  {elegida && <CheckIcon size={14} />}
                </span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
