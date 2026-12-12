import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { AuthContext, type AuthContextValue, type AuthUser } from '@/auth/AuthContext'
import { fixturePerfilUsuario } from '@/mocks/fixtures'
import { server } from '@/test/server'
import { renderWithProviders } from '@/test/renderWithProviders'
import MiPerfilPage, { AVISO_PERSONALIZACION_NO_DISPONIBLE } from './MiPerfilPage'

// jsdom no decodifica imágenes: el recorte real se prueba en RecorteFotografia.test.
vi.mock('@/components/ui/RecorteFotografia', () => ({
  RecorteFotografia: ({ onConfirmar, onCancelar, ocupado }: { onConfirmar: (f: File) => void; onCancelar: () => void; ocupado?: boolean }) => (
    <div>
      <button disabled={ocupado} onClick={() => onConfirmar(new File(['jpg'], 'recorte.jpg', { type: 'image/jpeg' }))} type="button">
        Usar esta fotografía
      </button>
      <button onClick={onCancelar} type="button">
        Cancelar
      </button>
    </div>
  ),
}))

const PERFIL_URL = '*/api/v1/auth/perfil/'
const FOTO_URL = '*/api/v1/auth/perfil/foto/'
const ESTUDIANTE: AuthUser = { cedula: '1104567890', roles: ['ESTUDIANTE'] }
const DECANO: AuthUser = { cedula: '1100000000', roles: ['DECANO'] }

function authValue(user: AuthUser): AuthContextValue {
  return {
    user,
    isAuthenticated: true,
    isLoading: false,
    login: () => true,
    logout: () => undefined,
    signOut: () => undefined,
    hasRole: (roles) => roles.some((role) => user.roles.includes(role)),
  }
}

function renderPagina(user: AuthUser = ESTUDIANTE) {
  return renderWithProviders(
    <AuthContext.Provider value={authValue(user)}>
      <MiPerfilPage />
    </AuthContext.Provider>,
  )
}

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0])

function entradaFoto(container: HTMLElement) {
  return container.querySelector('input[type="file"]') as HTMLInputElement
}

describe('MiPerfilPage (disponible)', () => {
  it('organiza el perfil en cuatro secciones con los datos reales, de solo lectura', async () => {
    const { container } = renderPagina()

    expect(screen.getByRole('heading', { level: 1, name: 'Mi perfil' })).toBeInTheDocument()
    for (const titulo of ['Identidad visual', 'Datos de la cuenta', 'Personalización', 'Seguridad de la cuenta']) {
      expect(await screen.findByRole('heading', { name: titulo })).toBeInTheDocument()
    }
    const datos = screen.getByRole('region', { name: 'Datos de la cuenta' })
    expect(await within(datos).findByText('Estudiante De Prueba')).toBeInTheDocument()
    expect(within(datos).getByText('estudiante.prueba@unl.edu.ec')).toBeInTheDocument()
    expect(within(datos).getByText('1104567890')).toBeInTheDocument()
    expect(within(datos).getByText('Estudiante')).toBeInTheDocument()
    // Nada institucional es editable.
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Avatar de Estudiante De Prueba' })).toHaveTextContent('EP')
    expect(screen.getByRole('link', { name: 'Restablecer mi contraseña por correo' })).toHaveAttribute('href', '/recuperar-contrasena')
    expect(screen.getByRole('link', { name: 'Perdí acceso a mi aplicación de autenticación' })).toHaveAttribute('href', '/restablecer-2fa')
    expect(screen.queryByText(AVISO_PERSONALIZACION_NO_DISPONIBLE)).not.toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('vista previa inmediata del accesorio; guardar lo persiste y «Descartar» vuelve al guardado', async () => {
    const user = userEvent.setup()
    let cuerpo: unknown
    server.use(
      http.patch(PERFIL_URL, async ({ request }) => {
        cuerpo = await request.json()
        return HttpResponse.json({ ...fixturePerfilUsuario, accesorio: 'graduacion' })
      }),
    )
    renderPagina()
    const guardar = await screen.findByRole('button', { name: 'Guardar accesorio' })
    expect(guardar).toBeDisabled()

    await user.click(await screen.findByRole('radio', { name: 'Graduación' }))
    expect(screen.getByRole('img', { name: /con accesorio Graduación/ })).toBeInTheDocument()
    expect(screen.getByText(/con accesorio Graduación \(sin guardar\)/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(screen.getByRole('radio', { name: 'Sin accesorio' })).toBeChecked()

    await user.click(screen.getByRole('radio', { name: 'Graduación' }))
    await user.click(guardar)

    await waitFor(() => expect(cuerpo).toEqual({ accesorio: 'graduacion' }))
    expect(await screen.findByText(/con accesorio Graduación\.$/)).toBeInTheDocument()
    expect(guardar).toBeDisabled()
  })

  it('una foto no permitida se rechaza antes de enviarla', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const { container } = renderPagina()
    await screen.findByRole('button', { name: 'Seleccionar fotografía' })

    await user.upload(entradaFoto(container), new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Formato no permitido')
    expect(screen.queryByRole('dialog', { name: 'Ajustar fotografía' })).not.toBeInTheDocument()
  })

  it('sube la foto recortada y el avatar la muestra sin cerrar sesión; un error del servidor se explica', async () => {
    const user = userEvent.setup()
    let intentos = 0
    server.use(
      http.put(FOTO_URL, () => {
        intentos += 1
        if (intentos === 1) {
          return HttpResponse.json(
            { detail: 'No se pudo leer la imagen: el archivo está dañado o incompleto.', code: 'imagen_corrupta' },
            { status: 400 },
          )
        }
        return HttpResponse.json({ ...fixturePerfilUsuario, foto: { version: 1, url: '/api/v1/auth/perfil/foto/?v=1' } })
      }),
      http.get(FOTO_URL, () => new HttpResponse(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/webp' } })),
    )
    const { container } = renderPagina()
    await screen.findByRole('button', { name: 'Seleccionar fotografía' })

    await user.upload(entradaFoto(container), new File([JPEG], 'yo.jpg', { type: 'image/jpeg' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Ajustar fotografía' })
    await user.click(within(dialogo).getByRole('button', { name: 'Usar esta fotografía' }))
    expect(await within(dialogo).findByText(/dañado o incompleto/)).toBeInTheDocument()

    await user.click(within(dialogo).getByRole('button', { name: 'Usar esta fotografía' }))

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Ajustar fotografía' })).not.toBeInTheDocument())
    const avatar = await screen.findByRole('img', { name: 'Fotografía de perfil de Estudiante De Prueba' })
    expect(avatar.querySelector('img')).toHaveAttribute('src', expect.stringMatching(/^blob:/))
    expect(screen.getByRole('button', { name: 'Cambiar fotografía' })).toBeEnabled()
  })

  it('quitar la foto pide confirmación y vuelve a las iniciales', async () => {
    const user = userEvent.setup()
    server.use(
      http.get(PERFIL_URL, () => HttpResponse.json({ ...fixturePerfilUsuario, foto: { version: 2, url: '/api/v1/auth/perfil/foto/?v=2' } })),
      http.get(FOTO_URL, () => new HttpResponse(new Uint8Array([1]), { headers: { 'Content-Type': 'image/webp' } })),
      http.delete(FOTO_URL, () => HttpResponse.json(fixturePerfilUsuario)),
    )
    renderPagina()

    await user.click(await screen.findByRole('button', { name: 'Quitar fotografía' }))
    const confirmacion = screen.getByRole('alertdialog', { name: '¿Quitar la fotografía de perfil?' })
    await user.click(within(confirmacion).getByRole('button', { name: 'Quitar fotografía' }))

    expect(await screen.findByRole('img', { name: 'Avatar de Estudiante De Prueba' })).toHaveTextContent('EP')
    expect(screen.getByRole('button', { name: 'Seleccionar fotografía' })).toBeInTheDocument()
  })
})

describe('MiPerfilPage (servidor sin la personalización)', () => {
  function sinPersonalizacion() {
    server.use(http.get(PERFIL_URL, () => new HttpResponse('Not Found', { status: 404 })))
  }

  it('404: datos de la sesión y del trámite, iniciales sin accesorio, aviso y acciones deshabilitadas', async () => {
    sinPersonalizacion()
    renderPagina()

    expect(await screen.findByText(AVISO_PERSONALIZACION_NO_DISPONIBLE, { selector: 'p[role="status"]' })).toBeInTheDocument()
    const datos = screen.getByRole('region', { name: 'Datos de la cuenta' })
    expect(await within(datos).findByText('estudiante.prueba@unl.edu.ec')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seleccionar fotografía' })).toBeDisabled()
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled()
    }
    expect(screen.getByRole('button', { name: 'Guardar accesorio' })).toBeDisabled()
    expect(screen.getByRole('img', { name: /^Avatar de / }).querySelector('img')).toBeNull()
  })

  it('404 para un funcionario: cédula y rol de la sesión', async () => {
    sinPersonalizacion()
    renderPagina(DECANO)

    await screen.findByText(AVISO_PERSONALIZACION_NO_DISPONIBLE, { selector: 'p[role="status"]' })
    const datos = screen.getByRole('region', { name: 'Datos de la cuenta' })
    expect(within(datos).getByText('1100000000')).toBeInTheDocument()
    expect(within(datos).getByText('Decanato')).toBeInTheDocument()
  })

  it('un 500 no se presenta como «próximamente»: se muestra el error con reintento', async () => {
    server.use(http.get(PERFIL_URL, () => HttpResponse.json({ detail: 'Error interno.' }, { status: 500 })))
    renderPagina()

    expect(await screen.findByRole('button', { name: 'Reintentar' }, { timeout: 4000 })).toBeInTheDocument()
    expect(screen.queryByText(AVISO_PERSONALIZACION_NO_DISPONIBLE, { selector: 'p[role="status"]' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seleccionar fotografía' })).toBeDisabled()
  })
})
