import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { describe, expect, it } from 'vitest'
import { AuthContext, type AuthContextValue, type AuthUser } from '@/auth/AuthContext'
import { fixturePerfilUsuario } from '@/mocks/fixtures'
import { server } from '@/test/server'
import { renderWithProviders } from '@/test/renderWithProviders'
import { AVISO_PERSONALIZACION_NO_DISPONIBLE } from './mensajes'
import MiPerfilPage from './MiPerfilPage'

const PERFIL_URL = '*/api/v1/auth/perfil/'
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

function renderPagina(user: AuthUser = ESTUDIANTE, ruta = '/estudiante/perfil') {
  return renderWithProviders(
    <AuthContext.Provider value={authValue(user)}>
      <Routes>
        <Route element={<MiPerfilPage />} path={ruta} />
        <Route element={<p>Editor</p>} path={`${ruta}/editar`} />
      </Routes>
    </AuthContext.Provider>,
    { route: ruta },
  )
}

describe('MiPerfilPage', () => {
  it('muestra la identidad, los datos de la cuenta y la seguridad', async () => {
    const { container } = renderPagina()

    expect(screen.getByRole('heading', { level: 1, name: 'Mi perfil' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 2, name: 'Estudiante De Prueba' })).toBeInTheDocument()
    const datos = within(screen.getByRole('region', { name: 'Datos de la cuenta' }))
    for (const valor of ['Estudiante De Prueba', 'estudiante.prueba@unl.edu.ec', '1104567890', 'Estudiante']) {
      expect(datos.getByText(valor)).toBeInTheDocument()
    }
    expect(screen.getByRole('link', { name: /Restablecer contraseña por correo/ })).toHaveAttribute('href', '/recuperar-contrasena')
    expect(screen.getByRole('link', { name: /Recuperar acceso a la aplicación de autenticación \(2FA\)/ })).toHaveAttribute(
      'href',
      '/restablecer-2fa',
    )
    expect(await axe(container)).toHaveNoViolations()
  })

  it('no contiene ningún control de edición', async () => {
    const { container } = renderPagina()
    await screen.findByRole('heading', { level: 2, name: 'Estudiante De Prueba' })

    expect(container.querySelector('input')).toBeNull()
    expect(screen.queryByText(/vista previa|fotografía|accesorio|banner/i)).not.toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('muestra el accesorio guardado; un banner guardado antes no cambia la cabecera', async () => {
    server.use(http.get(PERFIL_URL, () => HttpResponse.json({ ...fixturePerfilUsuario, accesorio: 'graduacion', banner: 'graduacion' })))
    const { container } = renderPagina()
    expect(await screen.findByRole('img', { name: 'Avatar de Estudiante De Prueba con accesorio Graduación' })).toBeInTheDocument()
    expect(container.querySelector('[data-banner]')).toBeNull()
  })

  it.each([
    [ESTUDIANTE, '/estudiante/perfil'],
    [DECANO, '/perfil'],
  ])('«Editar perfil» abre el editor de su portal (%#)', async (usuario, ruta) => {
    const user = userEvent.setup()
    renderPagina(usuario, ruta)
    await screen.findByRole('heading', { level: 2, name: 'Estudiante De Prueba' })
    await user.click(screen.getByRole('button', { name: 'Editar perfil' }))
    expect(await screen.findByText('Editor')).toBeInTheDocument()
  })

  it('404 del servidor: datos de la sesión, aviso y «Editar perfil» deshabilitado', async () => {
    server.use(http.get(PERFIL_URL, () => new HttpResponse('Not Found', { status: 404 })))
    renderPagina()

    expect(await screen.findByText(AVISO_PERSONALIZACION_NO_DISPONIBLE)).toBeInTheDocument()
    const datos = within(screen.getByRole('region', { name: 'Datos de la cuenta' }))
    expect(await datos.findByText('estudiante.prueba@unl.edu.ec')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar perfil' })).toBeDisabled()
  })

  it('404 para un funcionario: cédula y rol de la sesión', async () => {
    server.use(http.get(PERFIL_URL, () => new HttpResponse('Not Found', { status: 404 })))
    renderPagina(DECANO, '/perfil')

    await screen.findByText(AVISO_PERSONALIZACION_NO_DISPONIBLE)
    const datos = within(screen.getByRole('region', { name: 'Datos de la cuenta' }))
    expect(datos.getByText('1100000000')).toBeInTheDocument()
    expect(datos.getByText('Decanato')).toBeInTheDocument()
  })

  it('un 500 no se presenta como «no disponible»: error con reintento', async () => {
    server.use(http.get(PERFIL_URL, () => HttpResponse.json({ detail: 'Error interno.' }, { status: 500 })))
    renderPagina()

    expect(await screen.findByRole('button', { name: 'Reintentar' }, { timeout: 4000 })).toBeInTheDocument()
    expect(screen.queryByText(AVISO_PERSONALIZACION_NO_DISPONIBLE)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar perfil' })).toBeDisabled()
  })
})
