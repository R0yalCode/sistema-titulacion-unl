/**
 * Catálogo de accesorios temáticos del avatar (P5). Los identificadores son
 * los del backend (`domain/accesorios_perfil.py`); los gráficos son SVG
 * propios, locales y con fondo transparente (`src/assets/accesorios/`).
 *
 * La elección es libre: no cambia según la fecha ni se limita a una
 * temporada. El accesorio es independiente de la fotografía: se superpone
 * sin deformarla, con una posición relativa al avatar (porcentajes del lado),
 * válida para cualquier tamaño.
 */
import type { AccesorioId } from '@/api/endpoints/perfil'
import academico from '@/assets/accesorios/academico.svg'
import anioNuevo from '@/assets/accesorios/anio_nuevo.svg'
import corona from '@/assets/accesorios/corona.svg'
import cumpleanos from '@/assets/accesorios/cumpleanos.svg'
import cupido from '@/assets/accesorios/cupido.svg'
import divertido from '@/assets/accesorios/divertido.svg'
import graduacion from '@/assets/accesorios/graduacion.svg'
import halloween from '@/assets/accesorios/halloween.svg'
import navidad from '@/assets/accesorios/navidad.svg'
import sanPatricio from '@/assets/accesorios/san_patricio.svg'

export type { AccesorioId }

/** Caja del accesorio respecto al avatar, en % del lado (la altura sigue al SVG). */
export type PosicionAccesorio = { left: number; top: number; width: number; rotate?: number }

export type Accesorio = {
  id: AccesorioId
  nombre: string
  src: string
  posicion: PosicionAccesorio
}

export const ACCESORIOS: readonly Accesorio[] = [
  { id: 'graduacion', nombre: 'Graduación', src: graduacion, posicion: { left: 8, top: -40, width: 84, rotate: -6 } },
  { id: 'navidad', nombre: 'Navidad', src: navidad, posicion: { left: 6, top: -44, width: 88, rotate: -4 } },
  { id: 'halloween', nombre: 'Halloween', src: halloween, posicion: { left: 4, top: -58, width: 92 } },
  { id: 'cupido', nombre: 'Cupido', src: cupido, posicion: { left: 8, top: -28, width: 84 } },
  { id: 'cumpleanos', nombre: 'Cumpleaños', src: cumpleanos, posicion: { left: 24, top: -47, width: 58, rotate: 8 } },
  { id: 'anio_nuevo', nombre: 'Año nuevo', src: anioNuevo, posicion: { left: 10, top: -46, width: 80, rotate: -5 } },
  { id: 'corona', nombre: 'Corona', src: corona, posicion: { left: 18, top: -36, width: 64 } },
  { id: 'academico', nombre: 'Académico', src: academico, posicion: { left: 0, top: -12, width: 100 } },
  { id: 'san_patricio', nombre: 'San Patricio', src: sanPatricio, posicion: { left: 8, top: -52, width: 84, rotate: 4 } },
  { id: 'divertido', nombre: 'Divertido', src: divertido, posicion: { left: 10, top: -44, width: 80 } },
]

export function buscarAccesorio(id: string | null | undefined): Accesorio | null {
  return ACCESORIOS.find((accesorio) => accesorio.id === id) ?? null
}
