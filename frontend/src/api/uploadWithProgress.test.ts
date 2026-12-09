import { HttpResponse, delay, http } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearAccessToken, saveAccessToken } from '@/auth/storage'
import { server } from '@/test/server'
import { setUnauthorizedHandler, uploadWithProgress, type UploadProgress } from './client'

const URL_SUBIDA = 'http://localhost:8000/api/v1/subida/'

function cuerpo(): FormData {
  const body = new FormData()
  body.append('archivo', new File(['%PDF-1.4'], 'acta.pdf', { type: 'application/pdf' }))
  return body
}

/**
 * XMLHttpRequest mínimo para simular eventos de progreso de subida, que jsdom
 * no emite de forma controlable. Solo se usa en las pruebas de progreso; el
 * resto de casos pasa por el XMLHttpRequest real de jsdom interceptado por MSW.
 */
class XhrSimulado {
  static ultima: XhrSimulado | null = null
  upload = new EventTarget()
  status = 0
  responseText = ''
  timeout = 0
  cabeceras: Record<string, string> = {}
  private eventos = new EventTarget()
  constructor() {
    XhrSimulado.ultima = this
  }
  open() {}
  setRequestHeader(nombre: string, valor: string) {
    this.cabeceras[nombre] = valor
  }
  getResponseHeader() {
    return 'application/json'
  }
  addEventListener(tipo: string, fn: EventListener) {
    this.eventos.addEventListener(tipo, fn)
  }
  send() {}
  abort() {}
  progreso(loaded: number, total: number, lengthComputable = true) {
    const evento = new Event('progress') as Event & {
      loaded: number
      total: number
      lengthComputable: boolean
    }
    Object.assign(evento, { loaded, total, lengthComputable })
    this.upload.dispatchEvent(evento)
  }
  responder(status: number, json: unknown) {
    this.status = status
    this.responseText = JSON.stringify(json)
    this.eventos.dispatchEvent(new Event('load'))
  }
}

describe('uploadWithProgress', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    clearAccessToken()
    setUnauthorizedHandler(null)
  })

  it('informa el porcentaje real enviado y solo resuelve cuando responde el servidor', async () => {
    vi.stubGlobal('XMLHttpRequest', XhrSimulado)
    saveAccessToken('token-subida')
    const avances: UploadProgress[] = []
    let resuelta = false

    const promesa = uploadWithProgress<{ id: string }>('/api/v1/subida/', {
      body: cuerpo(),
      onProgress: (avance) => avances.push(avance),
    }).then((valor) => {
      resuelta = true
      return valor
    })

    const xhr = XhrSimulado.ultima as XhrSimulado
    expect(xhr.cabeceras.Authorization).toBe('Bearer token-subida')
    xhr.progreso(250, 1000)
    xhr.progreso(1000, 1000)
    await Promise.resolve()

    expect(avances.map((avance) => avance.percent)).toEqual([25, 100])
    // 100 % enviado no es "completado": el servidor todavía no respondió.
    expect(resuelta).toBe(false)

    xhr.responder(201, { id: 'doc-1' })
    await expect(promesa).resolves.toEqual({ id: 'doc-1' })
  })

  it('no inventa un porcentaje cuando el tamaño total no es computable', async () => {
    vi.stubGlobal('XMLHttpRequest', XhrSimulado)
    const avances: UploadProgress[] = []
    const promesa = uploadWithProgress('/api/v1/subida/', {
      body: cuerpo(),
      onProgress: (a) => avances.push(a),
    })

    const xhr = XhrSimulado.ultima as XhrSimulado
    xhr.progreso(512, 0, false)
    xhr.responder(201, {})
    await promesa

    expect(avances).toEqual([{ loaded: 512, total: null, percent: null }])
  })

  it('devuelve el JSON real de un 201', async () => {
    server.use(http.post(URL_SUBIDA, () => HttpResponse.json({ version: 2 }, { status: 201 })))

    await expect(uploadWithProgress('/api/v1/subida/', { body: cuerpo() })).resolves.toEqual({
      version: 2,
    })
  })

  it('normaliza un 400 con el mensaje real del backend', async () => {
    server.use(
      http.post(URL_SUBIDA, () =>
        HttpResponse.json(
          { detail: 'El archivo no es un PDF válido.', code: 'pdf_validation_error' },
          { status: 400 },
        ),
      ),
    )

    await expect(uploadWithProgress('/api/v1/subida/', { body: cuerpo() })).rejects.toMatchObject({
      error: { status: 400, message: 'El archivo no es un PDF válido.' },
    })
  })

  it('un 401 dispara el manejador global de sesión, igual que request', async () => {
    const manejador = vi.fn()
    setUnauthorizedHandler(manejador)
    server.use(
      http.post(URL_SUBIDA, () => HttpResponse.json({ detail: 'No autorizado.' }, { status: 401 })),
    )

    await expect(uploadWithProgress('/api/v1/subida/', { body: cuerpo() })).rejects.toMatchObject({
      error: { status: 401 },
    })
    expect(manejador).toHaveBeenCalledOnce()
  })

  it('produce un error de red cuando la conexión falla', async () => {
    server.use(http.post(URL_SUBIDA, () => HttpResponse.error()))

    await expect(uploadWithProgress('/api/v1/subida/', { body: cuerpo() })).rejects.toMatchObject({
      error: { isNetworkError: true },
    })
  })

  it('produce un error de tiempo agotado cuando se excede el plazo', async () => {
    server.use(
      http.post(URL_SUBIDA, async () => {
        await delay(200)
        return HttpResponse.json({}, { status: 201 })
      }),
    )

    await expect(
      uploadWithProgress('/api/v1/subida/', { body: cuerpo(), timeoutMs: 10 }),
    ).rejects.toMatchObject({
      error: { isTimeout: true },
    })
  })

  it('una señal ya abortada no envía nada', async () => {
    const enviada = vi.fn()
    server.use(
      http.post(URL_SUBIDA, () => {
        enviada()
        return HttpResponse.json({}, { status: 201 })
      }),
    )
    const controlador = new AbortController()
    controlador.abort()

    await expect(
      uploadWithProgress('/api/v1/subida/', { body: cuerpo(), signal: controlador.signal }),
    ).rejects.toMatchObject({ error: { isNetworkError: true } })
    expect(enviada).not.toHaveBeenCalled()
  })
})
