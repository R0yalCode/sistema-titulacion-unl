import { render, screen, within } from '@testing-library/react'
import { axe } from 'vitest-axe'
import { describe, expect, it } from 'vitest'
import { LoginResources } from './LoginResources'

describe('LoginResources', () => {
  it.each([
    [
      /^Manual de Usuario - Servicio de Autenticación Centralizada \(SAC\)/,
      'https://drive.google.com/file/d/1g2aVX_s-72jx4FFuqFxOJ224w5rWz5Ua/view?usp=sharing',
    ],
    [/^Ir al Servicio de Autenticación Centralizada \(SAC\)/, 'https://sac.unl.edu.ec/'],
  ])('enlaza %s de forma segura en otra pestaña', (name, href) => {
    render(<LoginResources />)
    const recursos = screen.getByRole('region', { name: 'Recursos de Apoyo' })
    const link = within(recursos).getByRole('link', { name })

    expect(link).toHaveAttribute('href', href)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('incluye la atribución de Apereo CAS con su versión', () => {
    render(<LoginResources />)
    const pie = screen.getByRole('contentinfo')

    expect(pie).toHaveTextContent('Copyright © 2005–2025 Apereo, Inc. Se reservan todos los derechos.')
    expect(pie).toHaveTextContent('Desarrollado por Apereo CAS 7.2.4 27/6/25, 9:10')
    expect(within(pie).getByRole('link', { name: 'Apereo CAS' })).toHaveAttribute(
      'href',
      'https://github.com/apereo/cas',
    )
  })

  it('no presenta violaciones de accesibilidad', async () => {
    const { container } = render(<LoginResources />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
