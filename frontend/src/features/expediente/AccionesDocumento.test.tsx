import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { saveAccessToken } from '@/auth/storage'
import { server } from '@/test/server'
import { AccionesDocumento, rutaDocumento, rutaResolucion } from './AccionesDocumento'

const DOCUMENTO_URL = '*/api/v1/peticiones/:id/documento/'

function renderAcciones() {
  return render(<AccionesDocumento nombre="respaldo.pdf" ruta={rutaDocumento('pet-1')} titulo="Récord académico" />)
}

describe('AccionesDocumento', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:documento')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => {
    vi.restoreAllMocks()
    sessionStorage.clear()
  })

  it('abre el PDF en el visor con la sesión del usuario, sin exponer un enlace', async () => {
    const user = userEvent.setup()
    saveAccessToken('token-de-prueba')
    let autorizacion: string | null = null
    server.use(
      http.get(DOCUMENTO_URL, ({ request }) => {
        autorizacion = request.headers.get('authorization')
        return new HttpResponse(new Blob(['%PDF-1.4']), {
          headers: { 'Content-Disposition': 'attachment; filename="record.pdf"' },
        })
      }),
    )
    const { container } = renderAcciones()

    await user.click(screen.getByRole('button', { name: 'Ver documento: Récord académico' }))

    const visor = await screen.findByRole('dialog', { name: 'Récord académico' })
    expect(autorizacion).toBe('Bearer token-de-prueba')
    expect(await within(visor).findByText(/Página 1 de/)).toBeInTheDocument()
    expect(within(visor).queryByRole('link')).not.toBeInTheDocument()
    expect(await axe(visor)).toHaveNoViolations()

    // Descargar desde el visor no vuelve a pedir el archivo.
    server.use(http.get(DOCUMENTO_URL, () => HttpResponse.error()))
    await user.click(within(visor).getByRole('button', { name: 'Descargar' }))
    expect(URL.createObjectURL).toHaveBeenCalled()
    await user.click(within(visor).getAllByRole('button', { name: 'Cerrar' }).at(-1)!)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(container.querySelector('a')).toBeNull()
  })

  it.each([
    [403, 'El rol del usuario no está autorizado.'],
    [404, 'No hay documento vigente.'],
  ])('un %i explica el motivo y no abre el visor', async (status, detail) => {
    const user = userEvent.setup()
    server.use(http.get(DOCUMENTO_URL, () => HttpResponse.json({ detail }, { status })))
    renderAcciones()
    await user.click(screen.getByRole('button', { name: /^Ver documento/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(detail)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: /^Ver documento/ })).toBeEnabled())
  })

  it('las resoluciones usan su propia ruta', () => {
    expect(rutaResolucion('exp-1', 'informe')).toBe('/api/v1/expedientes/exp-1/resoluciones/informe/')
  })
})
