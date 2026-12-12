/**
 * Catálogo de accesorios del avatar (P5). Los identificadores son
 * los del backend (`domain/accesorios_perfil.py`); los gráficos son SVG
 * propios, locales y con fondo transparente (`src/assets/accesorios/`).
 *
 * La interfaz ofrece solo «Graduación» (N2, 2026-12-11). Un identificador
 * retirado que siga guardado se muestra como «sin accesorio».
 *
 * El accesorio es independiente de la fotografía: se superpone sin
 * deformarla, con una posición relativa al avatar (porcentajes del lado),
 * válida para cualquier tamaño.
 */
import type { AccesorioId } from '@/api/endpoints/perfil'
import graduacion from '@/assets/accesorios/graduacion.svg'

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
]

export function buscarAccesorio(id: string | null | undefined): Accesorio | null {
  return ACCESORIOS.find((accesorio) => accesorio.id === id) ?? null
}
