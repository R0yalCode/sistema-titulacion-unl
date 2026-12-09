import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import type { AccesorioId } from '@/lib/accesorios'
import { SelectorAccesorio } from './SelectorAccesorio'

function Controlado({ inicial = null as AccesorioId | null, onCambiar = vi.fn() }) {
  const [valor, setValor] = useState<AccesorioId | null>(inicial)
  return (
    <SelectorAccesorio
      onCambiar={(nuevo) => {
        setValor(nuevo)
        onCambiar(nuevo)
      }}
      valor={valor}
    />
  )
}

describe('SelectorAccesorio', () => {
  it('ofrece «Sin accesorio» y los diez accesorios; sin elección marca «Sin accesorio»', async () => {
    const { container } = render(<Controlado />)

    const grupo = screen.getByRole('group', { name: 'Accesorio temático' })
    const radios = screen.getAllByRole('radio')
    expect(grupo).toBeInTheDocument()
    expect(radios).toHaveLength(11)
    expect(radios.map((radio) => radio.closest('label')?.textContent)).toEqual([
      'Sin accesorio',
      'Graduación',
      'Navidad',
      'Halloween',
      'Cupido',
      'Cumpleaños',
      'Año nuevo',
      'Corona',
      'Académico',
      'San Patricio',
      'Divertido',
    ])
    expect(screen.getByRole('radio', { name: 'Sin accesorio' })).toBeChecked()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('elegir y cambiar de accesorio en cualquier momento; volver a «Sin accesorio»', async () => {
    const user = userEvent.setup()
    const onCambiar = vi.fn()
    render(<Controlado onCambiar={onCambiar} />)

    await user.click(screen.getByRole('radio', { name: 'Halloween' }))
    await user.click(screen.getByRole('radio', { name: 'Corona' }))
    await user.click(screen.getByRole('radio', { name: 'Sin accesorio' }))

    expect(onCambiar.mock.calls.map(([valor]) => valor)).toEqual(['halloween', 'corona', null])
    expect(screen.getByRole('radio', { name: 'Sin accesorio' })).toBeChecked()
  })

  it('con teclado: las flechas recorren las opciones', async () => {
    const user = userEvent.setup()
    const onCambiar = vi.fn()
    render(<Controlado inicial="graduacion" onCambiar={onCambiar} />)

    screen.getByRole('radio', { name: 'Graduación' }).focus()
    await user.keyboard('{ArrowRight}')

    expect(screen.getByRole('radio', { name: 'Navidad' })).toBeChecked()
    expect(onCambiar).toHaveBeenLastCalledWith('navidad')
  })

  it('deshabilitado: no permite elegir y explica el motivo', () => {
    render(
      <SelectorAccesorio
        deshabilitado
        motivoDeshabilitado="La personalización estará disponible próximamente."
        onCambiar={() => undefined}
        valor={null}
      />,
    )
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled()
    }
    expect(screen.getByRole('group', { name: 'Accesorio temático' })).toHaveAccessibleDescription(
      'La personalización estará disponible próximamente.',
    )
  })
})
