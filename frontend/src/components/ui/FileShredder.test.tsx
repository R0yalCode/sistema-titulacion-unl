import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FileShredder, SHREDDER_DURATION_MS } from './FileShredder'

function tiras(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll('[class*="strip"]')).filter(
    (el) => el.tagName === 'SPAN',
  ) as HTMLElement[]
}

describe('FileShredder', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('anuncia la acción y oculta la animación a los lectores de pantalla', () => {
    const { container } = render(<FileShredder fileName="acta.pdf" onComplete={() => undefined} />)
    expect(screen.getByRole('status')).toHaveTextContent('Quitando acta.pdf…')
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
    expect(tiras(container)).toHaveLength(7)
  })

  it('termina una sola vez cuando acaba la última tira, aunque luego venza el respaldo', () => {
    vi.useFakeTimers()
    const onComplete = vi.fn()
    const { container } = render(<FileShredder fileName="acta.pdf" onComplete={onComplete} />)

    const lista = tiras(container)
    fireEvent.animationEnd(lista[0] as HTMLElement)
    expect(onComplete).not.toHaveBeenCalled()

    fireEvent.animationEnd(lista[lista.length - 1] as HTMLElement)
    expect(onComplete).toHaveBeenCalledOnce()

    act(() => {
      vi.advanceTimersByTime(SHREDDER_DURATION_MS + 1000)
    })
    expect(onComplete).toHaveBeenCalledOnce()
  })

  it('termina por el respaldo de tiempo si el navegador no emite animationend', () => {
    vi.useFakeTimers()
    const onComplete = vi.fn()
    render(<FileShredder fileName="acta.pdf" onComplete={onComplete} />)

    act(() => {
      vi.advanceTimersByTime(SHREDDER_DURATION_MS + 300)
    })
    expect(onComplete).toHaveBeenCalledOnce()
  })

  it('con prefers-reduced-motion termina de inmediato, sin animación', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduce'),
      media: query,
    }))
    const onComplete = vi.fn()
    render(<FileShredder fileName="acta.pdf" onComplete={onComplete} />)
    expect(onComplete).toHaveBeenCalledOnce()
  })
})
