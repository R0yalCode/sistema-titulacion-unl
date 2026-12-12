import { fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'vitest-axe'
import { describe, expect, it } from 'vitest'
import { ACCESORIOS } from '@/lib/accesorios'
import { LADO_AVATAR, UserAvatar, type TamanoAvatar } from './UserAvatar'

describe('UserAvatar', () => {
  it('con fotografía: imagen circular y nombre accesible', async () => {
    const { container } = render(<UserAvatar fotoUrl="blob:foto-1" nombre="Ana Pérez" />)

    expect(screen.getByRole('img', { name: 'Fotografía de perfil de Ana Pérez' })).toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute('src', 'blob:foto-1')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('sin fotografía: iniciales; sin nombre con letras: icono', () => {
    const { container, rerender } = render(<UserAvatar nombre="Ana María Pérez" />)
    expect(screen.getByRole('img', { name: 'Avatar de Ana María Pérez' })).toHaveTextContent('AP')
    expect(container.querySelector('img')).toBeNull()

    rerender(<UserAvatar nombre="—" />)
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('si la fotografía no carga, vuelve a las iniciales; una URL nueva lo intenta de nuevo', () => {
    const { container, rerender } = render(<UserAvatar fotoUrl="blob:rota" nombre="Ana Pérez" />)
    fireEvent.error(container.querySelector('img') as HTMLImageElement)

    expect(screen.getByRole('img', { name: 'Avatar de Ana Pérez' })).toHaveTextContent('AP')

    rerender(<UserAvatar fotoUrl="blob:nueva" nombre="Ana Pérez" />)
    expect(container.querySelector('img')).toHaveAttribute('src', 'blob:nueva')
  })

  it.each(ACCESORIOS.map((accesorio) => [accesorio.id, accesorio] as const))(
    'superpone el accesorio %s sin tocar la fotografía',
    (_id, accesorio) => {
      const { container } = render(<UserAvatar accesorio={accesorio.id} fotoUrl="blob:foto" nombre="Ana Pérez" />)
      const [foto, superpuesto] = Array.from(container.querySelectorAll('img'))

      expect(screen.getByRole('img', { name: `Fotografía de perfil de Ana Pérez con accesorio ${accesorio.nombre}` })).toBeInTheDocument()
      expect(foto).toHaveAttribute('src', 'blob:foto')
      expect(superpuesto).toHaveAttribute('src', accesorio.src)
      expect(superpuesto).toHaveAttribute('alt', '')
      expect(superpuesto?.style.width).toBe(`${accesorio.posicion.width}%`)
      expect(superpuesto?.style.top).toBe(`${accesorio.posicion.top}%`)
    },
  )

  it('sin accesorio (o uno desconocido) no superpone nada', () => {
    const { container, rerender } = render(<UserAvatar accesorio={null} nombre="Ana Pérez" />)
    expect(container.querySelector('img')).toBeNull()
    // @ts-expect-error identificador fuera del catálogo (dato antiguo o manipulado)
    rerender(<UserAvatar accesorio="inexistente" nombre="Ana Pérez" />)
    expect(container.querySelector('img')).toBeNull()
  })

  it.each(Object.entries(LADO_AVATAR) as [TamanoAvatar, number][])(
    'tamaño %s: caja de %i px con el accesorio proporcional',
    (tamano, lado) => {
      const { container } = render(<UserAvatar accesorio="graduacion" nombre="Ana Pérez" tamano={tamano} />)
      const caja = container.firstElementChild as HTMLElement
      expect(caja.style.width).toBe(`${lado}px`)
      expect(caja.style.height).toBe(`${lado}px`)
      expect((container.querySelector('img') as HTMLImageElement).style.width).toBe('84%')
    },
  )

  it('decorativo: oculto a lectores de pantalla (el nombre ya está al lado)', () => {
    const { container } = render(<UserAvatar decorativo nombre="Ana Pérez" />)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })
})
