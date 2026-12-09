import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  PAUSA_CONFIRMACION_MS,
  esperarConfirmacion,
  estadoSubida,
  useProgresoSubida,
} from './subidas'

describe('estadoSubida', () => {
  it('traduce el estado real de la mutación', () => {
    expect(estadoSubida({ isPending: false, isError: false, isSuccess: false })).toBe('pendiente')
    expect(estadoSubida({ isPending: true, isError: false, isSuccess: false })).toBe('cargando')
    expect(estadoSubida({ isPending: false, isError: true, isSuccess: false })).toBe('error')
    expect(estadoSubida({ isPending: false, isError: false, isSuccess: true })).toBe('completado')
  })

  it('una subida en curso prevalece sobre un resultado anterior', () => {
    expect(estadoSubida({ isPending: true, isError: true, isSuccess: false }, true)).toBe(
      'cargando',
    )
  })
})

describe('useProgresoSubida', () => {
  it('guarda el porcentaje real y conserva null cuando es desconocido', () => {
    const { result } = renderHook(() => useProgresoSubida())
    expect(result.current.percent).toBe(0)

    act(() => result.current.onProgress({ loaded: 50, total: 100, percent: 50 }))
    expect(result.current.percent).toBe(50)

    act(() => result.current.onProgress({ loaded: 50, total: null, percent: null }))
    expect(result.current.percent).toBeNull()

    act(() => result.current.reiniciar())
    expect(result.current.percent).toBe(0)
  })
})

describe('esperarConfirmacion', () => {
  afterEach(() => vi.useRealTimers())

  it('resuelve tras la pausa de confirmación', async () => {
    vi.useFakeTimers()
    let resuelta = false
    const promesa = esperarConfirmacion().then(() => {
      resuelta = true
    })
    await vi.advanceTimersByTimeAsync(PAUSA_CONFIRMACION_MS - 1)
    expect(resuelta).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await promesa
    expect(resuelta).toBe(true)
  })
})
