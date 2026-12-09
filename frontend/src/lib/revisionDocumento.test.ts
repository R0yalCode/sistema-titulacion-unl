import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { puedeEnviarseDocumento, useRevisionDocumento } from './revisionDocumento'

const pdf = (nombre = 'acta.pdf') => new File(['%PDF-1.7'], nombre, { type: 'application/pdf' })

describe('useRevisionDocumento', () => {
  it('sin vista previa correcta no se puede confirmar', () => {
    const archivo = pdf()
    const { result } = renderHook(() => useRevisionDocumento(archivo))
    act(() => result.current.confirmar(true))
    expect(result.current.confirmado).toBe(false)
    expect(result.current.confirmadoPara).toBeNull()
  })

  it('confirma el archivo exacto tras una vista previa correcta', () => {
    const archivo = pdf()
    const { result } = renderHook(() => useRevisionDocumento(archivo))
    act(() => result.current.registrarVistaPrevia(archivo, 'lista'))
    expect(result.current.vistaPreviaLista).toBe(true)
    act(() => result.current.confirmar(true))
    expect(result.current.confirmadoPara).toBe(archivo)
    act(() => result.current.confirmar(false))
    expect(result.current.confirmado).toBe(false)
  })

  it('al cambiar de archivo (aunque se llame igual) la confirmación deja de valer', () => {
    const primero = pdf('acta.pdf')
    const { result, rerender } = renderHook(({ archivo }) => useRevisionDocumento(archivo), {
      initialProps: { archivo: primero as File | null },
    })
    act(() => result.current.registrarVistaPrevia(primero, 'lista'))
    act(() => result.current.confirmar(true))
    expect(result.current.confirmado).toBe(true)

    const segundo = pdf('acta.pdf')
    rerender({ archivo: segundo })
    expect(result.current.vistaPreviaLista).toBe(false)
    expect(result.current.confirmado).toBe(false)

    // Volver a elegir el primero no recupera una confirmación anterior.
    rerender({ archivo: primero })
    expect(result.current.confirmado).toBe(true)
    rerender({ archivo: null })
    expect(result.current.confirmado).toBe(false)
  })

  it('un error del visor invalida la revisión y la confirmación de ese archivo', () => {
    const archivo = pdf()
    const { result } = renderHook(() => useRevisionDocumento(archivo))
    act(() => result.current.registrarVistaPrevia(archivo, 'lista'))
    act(() => result.current.confirmar(true))
    act(() => result.current.registrarVistaPrevia(archivo, 'error'))
    expect(result.current.vistaPreviaLista).toBe(false)
    expect(result.current.confirmado).toBe(false)
  })
})

describe('puedeEnviarseDocumento', () => {
  it('solo acepta el mismo objeto File confirmado', () => {
    const archivo = pdf()
    expect(puedeEnviarseDocumento(archivo, archivo)).toBe(true)
    expect(puedeEnviarseDocumento(archivo, null)).toBe(false)
    expect(puedeEnviarseDocumento(archivo, pdf())).toBe(false)
    expect(puedeEnviarseDocumento(null, null)).toBe(false)
  })
})
