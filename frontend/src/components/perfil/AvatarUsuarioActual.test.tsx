import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { AuthContext, type AuthContextValue } from '@/auth/AuthContext'
import { CLAVE_PERFIL } from '@/features/perfil'
import { fixturePerfilUsuario } from '@/mocks/fixtures'
import { server } from '@/test/server'
import { AvatarUsuarioActual } from './AvatarUsuarioActual'

const PERFIL_URL = '*/api/v1/auth/perfil/'
const FOTO_URL = '*/api/v1/auth/perfil/foto/'

function auth(autenticado: boolean): AuthContextValue {
  const user = autenticado ? { cedula: fixturePerfilUsuario.cedula, roles: ['ESTUDIANTE'] } : null
  return {
    user,
    isAuthenticated: autenticado,
    isLoading: false,
    login: vi.fn().mockReturnValue(true),
    logout: vi.fn(),
    signOut: vi.fn(),
    hasRole: () => autenticado,
  } as AuthContextValue
}

function renderAvatar(ui: ReactNode, { autenticado = true } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const resultado = render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={auth(autenticado)}>{ui}</AuthContext.Provider>
    </QueryClientProvider>,
  )
  return { ...resultado, queryClient }
}

describe('AvatarUsuarioActual (P6)', () => {
  it('muestra el accesorio guardado del usuario autenticado', async () => {
    server.use(http.get(PERFIL_URL, () => HttpResponse.json({ ...fixturePerfilUsuario, accesorio: 'graduacion' })))
    const { container } = renderAvatar(<AvatarUsuarioActual nombre="Estudiante De Prueba" tamano="lg" />)

    expect(await screen.findByRole('img', { name: 'Avatar de Estudiante De Prueba con accesorio Graduación' })).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('cambia en todas las vistas al guardar, sin cerrar sesión', async () => {
    const { queryClient } = renderAvatar(
      <>
        <AvatarUsuarioActual nombre="Estudiante De Prueba" tamano="sm" />
        <AvatarUsuarioActual nombre="Estudiante De Prueba" tamano="lg" />
      </>,
    )
    await waitFor(() => expect(queryClient.getQueryState(CLAVE_PERFIL)?.status).toBe('success'))
    expect(screen.getAllByRole('img', { name: 'Avatar de Estudiante De Prueba' })).toHaveLength(2)

    // Lo que hacen las mutaciones del perfil al recibir la respuesta del servidor.
    act(() => {
      queryClient.setQueryData(CLAVE_PERFIL, { ...fixturePerfilUsuario, accesorio: 'graduacion' })
    })
    expect(await screen.findAllByRole('img', { name: 'Avatar de Estudiante De Prueba con accesorio Graduación' })).toHaveLength(2)
  })

  it('carga la fotografía propia con una petición autenticada', async () => {
    server.use(
      http.get(PERFIL_URL, () =>
        HttpResponse.json({ ...fixturePerfilUsuario, foto: { version: 3, url: '/api/v1/auth/perfil/foto/?v=3' } }),
      ),
      http.get(FOTO_URL, () => new HttpResponse(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/webp' } })),
    )
    renderAvatar(<AvatarUsuarioActual nombre="Estudiante De Prueba" />)
    expect(await screen.findByRole('img', { name: 'Fotografía de perfil de Estudiante De Prueba' })).toBeInTheDocument()
  })

  it('sin la personalización en el servidor (404) quedan las iniciales sin accesorio', async () => {
    server.use(http.get(PERFIL_URL, () => HttpResponse.json({ detail: 'No encontrado.' }, { status: 404 })))
    renderAvatar(<AvatarUsuarioActual nombre="Estudiante De Prueba" />)
    const avatar = await screen.findByRole('img', { name: 'Avatar de Estudiante De Prueba' })
    expect(avatar).toHaveTextContent('EP')
    expect(avatar).not.toHaveAttribute('data-accesorio')
  })

  it('sin sesión no consulta el perfil', async () => {
    const consulta = vi.fn()
    server.use(
      http.get(PERFIL_URL, () => {
        consulta()
        return HttpResponse.json(fixturePerfilUsuario)
      }),
    )
    renderAvatar(<AvatarUsuarioActual nombre="Invitado" />, { autenticado: false })
    expect(screen.getByRole('img', { name: 'Avatar de Invitado' })).toBeInTheDocument()
    await new Promise((resolver) => setTimeout(resolver, 50))
    expect(consulta).not.toHaveBeenCalled()
  })

  it('en modo decorativo no duplica el nombre para los lectores de pantalla', () => {
    renderAvatar(<AvatarUsuarioActual decorativo nombre="Estudiante De Prueba" />)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
