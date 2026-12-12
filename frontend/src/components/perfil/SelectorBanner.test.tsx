import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { buscarBanner } from '@/lib/banners'
import { BannerPerfil } from './BannerPerfil'
import { SelectorBanner } from './SelectorBanner'

describe('SelectorBanner', () => {
  it('ofrece exclusivamente «Sin accesorio» y «Graduación», cada una con su vista previa', async () => {
    const user = userEvent.setup()
    const onCambiar = vi.fn()
    const { container } = render(<SelectorBanner onCambiar={onCambiar} valor={null} />)

    expect(screen.getByRole('group', { name: 'Banner del perfil' })).toBeInTheDocument()
    expect(screen.getAllByRole('radio').map((radio) => radio.closest('label')?.textContent)).toEqual([
      'Sin accesorio',
      'Graduación',
    ])
    expect(screen.getByRole('radio', { name: 'Sin accesorio' })).toBeChecked()
    expect(container.querySelectorAll('[data-banner="graduacion"]')).toHaveLength(1)
    await user.click(screen.getByRole('radio', { name: 'Graduación' }))
    expect(onCambiar).toHaveBeenCalledExactlyOnceWith('graduacion')
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('BannerPerfil', () => {
  it('es decorativo; sin accesorio o desconocido no lleva gráfico', () => {
    const { container, rerender } = render(<BannerPerfil banner="graduacion" />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('img')).toHaveAttribute('src', buscarBanner('graduacion')?.src)

    rerender(<BannerPerfil banner={null} />)
    expect(container.querySelector('img')).toBeNull()
    expect(buscarBanner('navidad')).toBeNull()
  })
})
