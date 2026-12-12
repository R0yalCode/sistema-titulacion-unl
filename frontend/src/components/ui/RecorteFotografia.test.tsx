import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import type { AreaRecorte } from '@/lib/fotoPerfil'
import { RecorteFotografia } from './RecorteFotografia'

function imagenFalsa(ancho: number, alto: number) {
  return async () => ({ naturalWidth: ancho, naturalHeight: alto }) as HTMLImageElement
}

const foto = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'yo.jpg', { type: 'image/jpeg' })

describe('RecorteFotografia', () => {
  it('muestra la vista previa local y entrega el recorte cuadrado centrado', async () => {
    const user = userEvent.setup()
    const exportar = vi.fn<(imagen: HTMLImageElement, area: AreaRecorte) => Promise<File>>(
      async () => new File(['x'], 'r.jpg', { type: 'image/jpeg' }),
    )
    const onConfirmar = vi.fn()
    const { container } = render(
      <RecorteFotografia
        archivo={foto()}
        cargarImagen={imagenFalsa(800, 600)}
        exportar={exportar}
        onCancelar={() => undefined}
        onConfirmar={onConfirmar}
      />,
    )

    const usar = screen.getByRole('button', { name: 'Usar esta fotografía' })
    await waitFor(() => expect(usar).toBeEnabled())
    expect(container.querySelector('img')).toHaveAttribute('src', expect.stringMatching(/^blob:/))
    await user.click(usar)

    // A zoom 1 se toma el cuadrado central de lado 600 de una imagen 800×600.
    expect(exportar.mock.calls[0]?.[1]).toEqual({ x: 100, y: 0, lado: 600 })
    expect(onConfirmar).toHaveBeenCalledWith(expect.any(File))
    expect(await axe(container)).toHaveNoViolations()
  })

  it('con teclado: mover y acercar cambia el área recortada sin salirse de la imagen', async () => {
    const user = userEvent.setup()
    const exportar = vi.fn<(imagen: HTMLImageElement, area: AreaRecorte) => Promise<File>>(
      async () => new File(['x'], 'r.jpg', { type: 'image/jpeg' }),
    )
    render(
      <RecorteFotografia
        archivo={foto()}
        cargarImagen={imagenFalsa(800, 600)}
        exportar={exportar}
        onCancelar={() => undefined}
        onConfirmar={() => undefined}
      />,
    )
    const derecha = screen.getByRole('button', { name: 'Mover a la derecha' })
    await waitFor(() => expect(derecha).toBeEnabled())

    // Mover a la derecha muestra más de la parte izquierda (x disminuye) hasta el borde.
    for (let i = 0; i < 20; i += 1) {
      await user.click(derecha)
    }
    await user.click(screen.getByRole('button', { name: 'Usar esta fotografía' }))
    expect(exportar.mock.calls[0]?.[1]).toEqual({ x: 0, y: 0, lado: 600 })

    // Zoom ×2: el lado visible se reduce a la mitad.
    const zoom = screen.getByRole('slider', { name: 'Zoom' })
    await user.click(screen.getByRole('button', { name: 'Centrar' }))
    // jsdom no mueve un control deslizante con las flechas: se fija el valor.
    fireEvent.change(zoom, { target: { value: '2' } })
    await user.click(screen.getByRole('button', { name: 'Usar esta fotografía' }))
    const area = exportar.mock.calls[1]?.[1] as AreaRecorte
    expect(area.lado).toBeCloseTo(300)
    expect(area.x).toBeCloseTo(250)
    expect(area.y).toBeCloseTo(150)
  })

  it('libera la URL de objeto al desmontar', async () => {
    const revocar = vi.spyOn(URL, 'revokeObjectURL')
    const { unmount } = render(
      <RecorteFotografia archivo={foto()} cargarImagen={imagenFalsa(400, 400)} onCancelar={() => undefined} onConfirmar={() => undefined} />,
    )
    await screen.findByRole('button', { name: 'Usar esta fotografía' })
    unmount()
    expect(revocar).toHaveBeenCalledWith(expect.stringMatching(/^blob:/))
    revocar.mockRestore()
  })

  it('una imagen ilegible o diminuta muestra el error y no permite usarla', async () => {
    const { rerender } = render(
      <RecorteFotografia
        archivo={foto()}
        cargarImagen={async () => Promise.reject(new Error('dañada'))}
        onCancelar={() => undefined}
        onConfirmar={() => undefined}
      />,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(/dañado/)
    expect(screen.getByRole('button', { name: 'Usar esta fotografía' })).toBeDisabled()

    rerender(
      <RecorteFotografia archivo={foto()} cargarImagen={imagenFalsa(40, 40)} onCancelar={() => undefined} onConfirmar={() => undefined} />,
    )
    expect(await screen.findByText(/al menos 64 × 64/)).toBeInTheDocument()
  })

  it('"Cancelar" no envía nada', async () => {
    const user = userEvent.setup()
    const onCancelar = vi.fn()
    const onConfirmar = vi.fn()
    render(
      <RecorteFotografia archivo={foto()} cargarImagen={imagenFalsa(400, 400)} onCancelar={onCancelar} onConfirmar={onConfirmar} />,
    )
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCancelar).toHaveBeenCalledOnce()
    expect(onConfirmar).not.toHaveBeenCalled()
  })
})
