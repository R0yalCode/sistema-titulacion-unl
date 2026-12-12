import { request, uploadWithProgress, type OpcionesSubida } from '../client'

/**
 * Accesorios que ofrece la interfaz. El backend conserva identificadores
 * anteriores en su catálogo; `buscarAccesorio` los trata como «sin accesorio».
 */
export type AccesorioId = 'graduacion'

/** Banners de «Mi perfil» (idénticos a los del backend). */
export type BannerId = 'graduacion'

/** Cambios de personalización; una clave omitida no cambia, `null` la quita. */
export type CambiosPersonalizacion = { accesorio?: AccesorioId | null; banner?: BannerId | null }

export type PerfilUsuario = {
  id: string
  nombre_completo: string | null
  nombres: string | null
  apellidos: string | null
  email: string | null
  cedula: string | null
  roles: string[]
  /** `null` = sin accesorio. */
  accesorio: AccesorioId | null
  /** `null` = banner institucional sin decoración. */
  banner: BannerId | null
  /** `null` = sin fotografía. `url` cambia de versión con cada cambio. */
  foto: { version: number; url: string } | null
}

export const RUTA_PERFIL = '/api/v1/auth/perfil/'
export const RUTA_FOTO_PERFIL = '/api/v1/auth/perfil/foto/'

/**
 * `GET /api/v1/auth/perfil/`: perfil del usuario autenticado (sin
 * identificadores: siempre el propio). Los datos institucionales son de solo
 * lectura. Un 404 indica que el servidor aún no ofrece la personalización.
 */
export function getPerfil(): Promise<PerfilUsuario> {
  return request<PerfilUsuario>(RUTA_PERFIL)
}

/** `PATCH`: accesorio y/o banner en una sola petición (todo o nada). */
export function personalizarPerfil(cambios: CambiosPersonalizacion): Promise<PerfilUsuario> {
  return request<PerfilUsuario>(RUTA_PERFIL, { method: 'PATCH', body: cambios })
}

/**
 * `PUT /api/v1/auth/perfil/foto/` (multipart, campo `foto`). El servidor
 * valida la firma, el tipo, el tamaño (≤ 5 MB) y las dimensiones, y guarda un
 * WebP de 512 px sin metadatos. 400 con `code` estable si no es válida.
 */
export function subirFotoPerfil(foto: File, opciones: OpcionesSubida = {}): Promise<PerfilUsuario> {
  const datos = new FormData()
  datos.append('foto', foto)
  return uploadWithProgress<PerfilUsuario>(RUTA_FOTO_PERFIL, { method: 'PUT', body: datos, ...opciones })
}

/** `DELETE`: quita la fotografía. */
export function quitarFotoPerfil(): Promise<PerfilUsuario> {
  return request<PerfilUsuario>(RUTA_FOTO_PERFIL, { method: 'DELETE' })
}

/** La fotografía propia como `Blob` (petición autenticada; `<img>` no envía el token). */
export function getFotoPerfil(url: string, signal?: AbortSignal): Promise<Blob> {
  return request<Blob>(url, { responseType: 'blob', signal })
}
