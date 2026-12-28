import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it } from 'vitest'
import { FloatingField, type FloatingFieldProps } from './FloatingField'

function Campo(props: Partial<FloatingFieldProps>) {
  const [value, setValue] = useState('')
  return (
    <FloatingField
      id="campo"
      label="Nombre de usuario"
      required
      value={value}
      onChange={(event) => setValue(event.target.value)}
      {...props}
    />
  )
}

/** La etiqueta sube cuando la regla CSS de «flotar» se aplica (css: true). */
function etiquetaArriba(): boolean {
  const label = screen.getByText(/^Nombre de usuario/)
  return getComputedStyle(label).transform.includes('scale(0.75)')
}

describe('FloatingField', () => {
  it('la etiqueta está asociada al campo y sigue visible al escribir', async () => {
    const user = userEvent.setup()
    render(<Campo />)

    await user.click(screen.getByLabelText(/^Nombre de usuario/))
    expect(screen.getByLabelText(/^Nombre de usuario/)).toHaveFocus()
    await user.keyboard('abc')
    expect(screen.getByLabelText(/^Nombre de usuario/)).toHaveValue('abc')
    expect(screen.getByText(/^Nombre de usuario/)).toBeVisible()
  })

  it('sube con el foco, sigue arriba con contenido y vuelve a su sitio vacía y sin foco', async () => {
    const user = userEvent.setup()
    render(<Campo />)
    expect(etiquetaArriba()).toBe(false)

    await user.tab()
    expect(etiquetaArriba()).toBe(true)

    await user.keyboard('a')
    await user.tab()
    expect(etiquetaArriba()).toBe(true)

    await user.clear(screen.getByLabelText(/^Nombre de usuario/))
    await user.tab()
    expect(etiquetaArriba()).toBe(false)
  })

  it('solo anuncia el mensaje cuando el valor fue rechazado', () => {
    const { rerender } = render(<Campo message="Campo requerido." />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    rerender(<Campo invalid message="Campo requerido." />)
    expect(screen.getByRole('alert')).toHaveTextContent('Campo requerido.')
    expect(screen.getByLabelText(/^Nombre de usuario/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('no presenta violaciones de accesibilidad', async () => {
    const { container } = render(<Campo invalid message="Campo requerido." />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
