/**
 * Catálogo de banners de «Mi perfil» (N3). Identificadores del backend
 * (`domain/banners_perfil.py`); `null` es el banner institucional sin
 * decoración. El gráfico es un SVG propio con fondo transparente.
 */
import type { BannerId } from '@/api/endpoints/perfil'
import graduacion from '@/assets/banners/graduacion.svg'

export type { BannerId }

export type Banner = { id: BannerId; nombre: string; src: string }

export const BANNERS: readonly Banner[] = [{ id: 'graduacion', nombre: 'Graduación', src: graduacion }]

export function buscarBanner(id: string | null | undefined): Banner | null {
  return BANNERS.find((banner) => banner.id === id) ?? null
}
