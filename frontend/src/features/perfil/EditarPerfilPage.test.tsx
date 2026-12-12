import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { fixturePerfilUsuario } from '@/mocks/fixtures'
import { server } from '@/test/server'
import { renderWithProviders } from '@/test/renderWithProviders'
import EditarPerfilPage from './EditarPerfilPage'
import { AVISO_PERSONALIZACION_NO_DISPONIBLE } from './mensajes'

// jsdom no decodifica imágenes: el recorte real se prueba en RecorteFotografia.test.
vi.mock('@/components/ui/RecorteFotografia', () => ({
  RecorteFotografia: ({ onConfirmar, onCancelar }: { onConfirmar: (f: File) => void; onCancelar: () => void }) => (
    <div>
      <button onClick={() => onConfirmar(new File(['jpg'], 'recorte.jpg', { type: 'image/jpeg' }))} type="button">
        Usar esta fotografía
      </button>
      <button onClick={onCancelar} type="button">
        Cancelar recorte
      </button>
    </div>
  ),
}))

const PERFIL_URL = '*/api/v1/auth/perfil/'
const FOTO_URL = '*/api/v1/auth/perfil/foto/'
const CON_FOTO = { ...fixturePerfilUsuario, foto: { version: 1, url: '/api/v1/auth/perfil/foto/?v=1' } }
const JPEG = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0])], 'yo.jpg', { type: 'image/jpeg' })

function renderPagina() {
  return renderWithProviders(
    <Routes>
      <Route element={<EditarPerfilPage />} path="/perfil/editar" />
      <Route element={<p>Vista principal</p>} path="/perfil" />
    </Routes>,
    { route: '/perfil/editar' },
  )
}

async function elegirFoto(user: ReturnType<typeof userEvent.setup>, container: HTMLElement) {
  await screen.findByRole('button', { name: /(Seleccionar|Cambiar) fotografía/ })
  await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, JPEG)
  await user.click(await screen.findByRole('button', { name: 'Usar esta fotografía' }))
}

const previa = () => screen.getByRole('region', { name: 'Vista previa del perfil' })
const grupo = (name: string) => within(screen.getByRole('group', { name }))

describe('EditarPerfilPage', () => {
  it('reúne fotografía, accesorio y banner; sin cambios no se puede guardar', async () => {
    const { container } = renderPagina()

    for (const titulo of ['Fotografía de perfil', 'Accesorio del avatar', 'Banner del perfil']) {
      expect(await screen.findByRole('heading', { name: titulo })).toBeInTheDocument()
    }
    expect(screen.getAllByRole('radio')).toHaveLength(4)
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled()
    expect(screen.queryByText(/ningún archivo/i)).not.toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('previsualiza y guarda accesorio y banner juntos; vuelve solo tras confirmarlo el servidor', async () => {
    const user = userEvent.setup()
    const cuerpos: unknown[] = []
    let responder: () => void = () => undefined
    const espera = new Promise<void>((resolve) => (responder = resolve))
    server.use(
      http.patch(PERFIL_URL, async ({ request }) => {
        cuerpos.push(await request.json())
        await espera
        return HttpResponse.json({ ...fixturePerfilUsuario, accesorio: 'graduacion', banner: 'graduacion' })
      }),
    )
    renderPagina()
    await screen.findAllByRole('radio')

    await user.click(grupo('Accesorio del avatar').getByRole('radio', { name: 'Graduación' }))
    await user.click(grupo('Banner del perfil').getByRole('radio', { name: 'Graduación' }))
    expect(within(previa()).getByRole('img', { name: /con accesorio Graduación/ })).toBeInTheDocument()
    expect(previa().querySelector('[data-banner="graduacion"]')).toBeInTheDocument()
    expect(cuerpos).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByRole('button', { name: 'Guardando…' })).toBeDisabled()
    expect(screen.queryByText('Vista principal')).not.toBeInTheDocument()
    responder()

    expect(await screen.findByText('Vista principal')).toBeInTheDocument()
    expect(cuerpos).toEqual([{ accesorio: 'graduacion', banner: 'graduacion' }])
  })

  it('la foto elegida se previsualiza sin enviarse y se puede recuperar la anterior', async () => {
    const user = userEvent.setup()
    const enviar = vi.fn(() => HttpResponse.json(CON_FOTO))
    server.use(
      http.get(PERFIL_URL, () => HttpResponse.json(CON_FOTO)),
      http.get(FOTO_URL, () => new HttpResponse(new Uint8Array([1]), { headers: { 'Content-Type': 'image/webp' } })),
      http.put(FOTO_URL, enviar),
    )
    const { container } = renderPagina()
    await waitFor(() => expect(previa().querySelector('img')).toBeInTheDocument())
    const anterior = previa().querySelector('img')?.getAttribute('src')

    await elegirFoto(user, container)
    expect(screen.getByText('yo.jpg')).toBeInTheDocument()
    expect(previa().querySelector('img')?.getAttribute('src')).not.toBe(anterior)

    await user.click(screen.getByRole('button', { name: 'Recuperar la anterior' }))
    expect(previa().querySelector('img')).toHaveAttribute('src', anterior)
    expect(screen.queryByText('yo.jpg')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled()
    expect(enviar).not.toHaveBeenCalled()
  })

  it.each([
    ['formato', new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }), /Formato no permitido/],
    ['tamaño', new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.jpg', { type: 'image/jpeg' }), /máximo de 5 MB/],
  ])('rechaza la foto por %s sin abrir el recorte', async (_caso, archivo, mensaje) => {
    const user = userEvent.setup({ applyAccept: false })
    const { container } = renderPagina()
    await screen.findByRole('button', { name: 'Seleccionar fotografía' })

    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, archivo)

    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('si falla la foto no se guarda nada y se muestra el motivo del servidor', async () => {
    const user = userEvent.setup()
    const patch = vi.fn(() => HttpResponse.json(fixturePerfilUsuario))
    server.use(
      http.put(FOTO_URL, () => HttpResponse.json({ detail: 'La imagen está dañada.', code: 'imagen_corrupta' }, { status: 400 })),
      http.patch(PERFIL_URL, patch),
    )
    const { container } = renderPagina()
    await elegirFoto(user, container)
    await user.click(grupo('Banner del perfil').getByRole('radio', { name: 'Graduación' }))
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('No se guardaron los cambios')
    expect(alerta).toHaveTextContent('La imagen está dañada.')
    expect(patch).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeEnabled()
  })

  it('guardado parcial: lo dice y el reintento no vuelve a enviar la foto', async () => {
    const user = userEvent.setup()
    let fotos = 0
    let parches = 0
    server.use(
      http.put(FOTO_URL, () => {
        fotos += 1
        return HttpResponse.json(CON_FOTO)
      }),
      http.get(FOTO_URL, () => new HttpResponse(new Uint8Array([1]), { headers: { 'Content-Type': 'image/webp' } })),
      http.patch(PERFIL_URL, () => {
        parches += 1
        return parches === 1
          ? HttpResponse.json({ detail: 'Error interno.' }, { status: 500 })
          : HttpResponse.json({ ...CON_FOTO, banner: 'graduacion' })
      }),
    )
    const { container } = renderPagina()
    await elegirFoto(user, container)
    await user.click(grupo('Banner del perfil').getByRole('radio', { name: 'Graduación' }))
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('La fotografía se actualizó, pero')

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Vista principal')).toBeInTheDocument()
    expect([fotos, parches]).toEqual([1, 2])
  })

  it('quitar la foto solo se envía al guardar', async () => {
    const user = userEvent.setup()
    const borrar = vi.fn(() => HttpResponse.json(fixturePerfilUsuario))
    server.use(
      http.get(PERFIL_URL, () => HttpResponse.json(CON_FOTO)),
      http.get(FOTO_URL, () => new HttpResponse(new Uint8Array([1]), { headers: { 'Content-Type': 'image/webp' } })),
      http.delete(FOTO_URL, borrar),
    )
    renderPagina()
    await user.click(await screen.findByRole('button', { name: 'Quitar fotografía' }))
    expect(within(previa()).getByRole('img', { name: /^Avatar de/ })).toHaveTextContent('EP')
    expect(borrar).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByText('Vista principal')).toBeInTheDocument()
    expect(borrar).toHaveBeenCalledOnce()
  })

  it('cancelar: sale directamente sin cambios y pide confirmación con ellos', async () => {
    const user = userEvent.setup()
    renderPagina()
    await screen.findAllByRole('radio')
    await user.click(grupo('Accesorio del avatar').getByRole('radio', { name: 'Graduación' }))

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    const dialogo = await screen.findByRole('alertdialog', { name: '¿Descartar los cambios?' })
    await user.click(within(dialogo).getByRole('button', { name: 'Seguir editando' }))
    expect(grupo('Accesorio del avatar').getByRole('radio', { name: 'Graduación' })).toBeChecked()

    await user.click(grupo('Accesorio del avatar').getByRole('radio', { name: 'Sin accesorio' }))
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(await screen.findByText('Vista principal')).toBeInTheDocument()
  })

  it('404 del servidor: no ofrece controles que no podría guardar', async () => {
    server.use(http.get(PERFIL_URL, () => new HttpResponse('Not Found', { status: 404 })))
    renderPagina()

    expect(await screen.findByText(AVISO_PERSONALIZACION_NO_DISPONIBLE)).toBeInTheDocument()
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument()
  })
})
