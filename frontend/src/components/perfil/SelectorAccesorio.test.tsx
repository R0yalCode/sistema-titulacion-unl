import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import type { AccesorioId } from '@/lib/accesorios'
import { SelectorAccesorio } from './SelectorAccesorio'

function Controlado({ onCambiar = vi.fn() }) {
  const [valor, setValor] = useState<AccesorioId | null>(null)
  return (
    <SelectorAccesorio
      fotoUrl="blob:foto"
      nombre="Ana Pérez"
      onCambiar={(nuevo) => {
        setValor(nuevo)
        onCambiar(nuevo)
      }}
      valor={valor}
    />
  )
}

describe('SelectorAccesorio', () => {
  it('ofrece exclusivamente «Sin accesorio» y «Graduación»', async () => {
    const { container } = render(<Controlado />)

    expect(screen.getByRole('group', { name: 'Accesorio del avatar' })).toBeInTheDocument()
    expect(screen.getAllByRole('radio').map((radio) => radio.closest('label')?.textContent)).toEqual([
      'Sin accesorio',
      'Graduación',
    ])
    expect(screen.getByRole('radio', { name: 'Sin accesorio' })).toBeChecked()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('cada tarjeta muestra el avatar del usuario; solo «Graduación» lleva el birrete', () => {
    const { container } = render(<Controlado />)
    expect(container.querySelectorAll('img[src="blob:foto"]')).toHaveLength(2)
    expect(container.querySelectorAll('[data-accesorio="graduacion"]')).toHaveLength(1)
  })

  it('se elige con el ratón y con el teclado', async () => {
    const user = userEvent.setup()
    const onCambiar = vi.fn()
    render(<Controlado onCambiar={onCambiar} />)

    await user.click(screen.getByRole('radio', { name: 'Graduación' }))
    await user.keyboard('{ArrowLeft}')

    expect(onCambiar.mock.calls.map(([valor]) => valor)).toEqual(['graduacion', null])
  })

  it('deshabilitado: no permite elegir', () => {
    render(<SelectorAccesorio deshabilitado nombre="Ana" onCambiar={() => undefined} valor={null} />)
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled()
    }
  })
})
