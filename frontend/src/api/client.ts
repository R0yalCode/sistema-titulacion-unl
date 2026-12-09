import { getAccessToken } from '@/auth/storage'
import { getEnv } from '@/lib/env'
import { ApiRequestError, networkApiError, normalizeApiError, timeoutApiError } from './errors'

const DEFAULT_TIMEOUT_MS = 30_000
/** Las subidas de PDF (hasta 10 MB) disponen de más margen que una petición JSON. */
export const UPLOAD_TIMEOUT_MS = 120_000

type RequestOptions = {
  method?: string
  body?: unknown
  signal?: AbortSignal
  timeoutMs?: number
  /** Omite el manejador global de 401 (p. ej. el propio endpoint de login). */
  skipAuthHandler?: boolean
  /** `blob` para contenido binario autenticado (p. ej. la fotografía de perfil). */
  responseType?: 'json' | 'blob'
}

let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) {
    return null
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    return null
  }

  const text = await response.text()
  return text ? JSON.parse(text) : null
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    signal,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    skipAuthHandler = false,
    responseType = 'json',
  } = options
  const env = getEnv()
  const controller = new AbortController()
  let timedOut = false
  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  signal?.addEventListener('abort', () => controller.abort())

  const headers: Record<string, string> = {}
  const token = getAccessToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json'
  }

  let response: Response
  try {
    response = await fetch(`${env.apiBaseUrl}${path}`, {
      method,
      headers,
      body: isFormData ? (body as FormData) : body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
  } catch (error) {
    clearTimeout(timeoutId)
    // El fetch nativo de Node (undici) y jsdom exponen clases DOMException de
    // "realms" distintos; instanceof DOMException falla entre ellas, así que
    // se identifica el abort por error.name, que sí es estable.
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiRequestError(timedOut ? timeoutApiError() : networkApiError())
    }
    throw new ApiRequestError(networkApiError())
  }
  clearTimeout(timeoutId)

  if (response.status === 401 && !skipAuthHandler) {
    unauthorizedHandler?.()
  }

  if (!response.ok) {
    const parsedBody = await parseResponseBody(response).catch(() => null)
    throw new ApiRequestError(normalizeApiError(response.status, parsedBody))
  }

  if (responseType === 'blob') {
    return (await response.blob()) as T
  }
  return (await parseResponseBody(response)) as T
}

/**
 * Progreso real de una subida. `percent` es `null` cuando el navegador no
 * conoce el tamaño total (`lengthComputable` falso): en ese caso la interfaz
 * no debe inventar un porcentaje.
 */
export type UploadProgress = {
  loaded: number
  total: number | null
  percent: number | null
}

export type UploadOptions = {
  method?: string
  body: FormData
  signal?: AbortSignal
  timeoutMs?: number
  /** Se invoca con los bytes realmente enviados al servidor. */
  onProgress?: (progress: UploadProgress) => void
}

/** Opciones que los endpoints de subida exponen a la interfaz. */
export type OpcionesSubida = Pick<UploadOptions, 'onProgress' | 'signal'>

function parseXhrBody(xhr: XMLHttpRequest): unknown {
  if (xhr.status === 204 || xhr.status === 205) {
    return null
  }
  const contentType = xhr.getResponseHeader('content-type') ?? ''
  if (!contentType.includes('application/json') || !xhr.responseText) {
    return null
  }
  return JSON.parse(xhr.responseText)
}

/**
 * Envío `multipart/form-data` con progreso real de subida. `fetch` no expone
 * el avance del cuerpo enviado, por eso se usa `XMLHttpRequest` (nativo, sin
 * dependencias). Conserva el contrato de `request`: cabecera `Authorization`,
 * manejador global de 401, tiempo máximo y errores normalizados (`ApiRequestError`).
 *
 * El 100 % de `onProgress` solo significa que el navegador terminó de enviar
 * los bytes; la promesa no se resuelve hasta que el servidor responde, de modo
 * que la interfaz puede distinguir "procesando" de "completado".
 */
export function uploadWithProgress<T>(path: string, options: UploadOptions): Promise<T> {
  const { method = 'POST', body, signal, timeoutMs = UPLOAD_TIMEOUT_MS, onProgress } = options
  const env = getEnv()

  return new Promise<T>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ApiRequestError(networkApiError()))
      return
    }

    const xhr = new XMLHttpRequest()
    let settled = false
    const finish = (action: () => void) => {
      if (settled) {
        return
      }
      settled = true
      signal?.removeEventListener('abort', onAbort)
      action()
    }
    const onAbort = () => {
      xhr.abort()
      finish(() => reject(new ApiRequestError(networkApiError())))
    }

    xhr.open(method, `${env.apiBaseUrl}${path}`)
    xhr.timeout = timeoutMs
    const token = getAccessToken()
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    }

    if (onProgress) {
      xhr.upload.addEventListener('progress', (event) => {
        const total = event.lengthComputable && event.total > 0 ? event.total : null
        const percent = total === null ? null : Math.min(100, Math.round((event.loaded / total) * 100))
        onProgress({ loaded: event.loaded, total, percent })
      })
    }

    xhr.addEventListener('load', () => {
      if (xhr.status === 401) {
        unauthorizedHandler?.()
      }
      let parsed: unknown = null
      try {
        parsed = parseXhrBody(xhr)
      } catch {
        parsed = null
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        finish(() => reject(new ApiRequestError(normalizeApiError(xhr.status, parsed))))
        return
      }
      finish(() => resolve(parsed as T))
    })
    xhr.addEventListener('error', () => finish(() => reject(new ApiRequestError(networkApiError()))))
    xhr.addEventListener('timeout', () => finish(() => reject(new ApiRequestError(timeoutApiError()))))
    xhr.addEventListener('abort', () => finish(() => reject(new ApiRequestError(networkApiError()))))
    signal?.addEventListener('abort', onAbort)

    xhr.send(body)
  })
}
