import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor, act } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fixturePerfilUsuario } from '@/mocks/fixtures'
import { server } from '@/test/server'
import { usePersonalizarPerfil, useFotoPerfil, usePerfil, useQuitarFotoPerfil } from './queries'

const PERFIL_URL = '*/api/v1/auth/perfil/'
const FOTO_URL = '*/api/v1/auth/perfil/foto/'

function envoltorio() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { queryClient, wrapper }
}

describe('perfil: disponibilidad', () => {
  it('disponible con 200', async () => {
    const { wrapper } = envoltorio()
    const { result } = renderHook(() => usePerfil(), { wrapper })
    await waitFor(() => expect(result.current.disponibilidad).toBe('disponible'))
    expect(result.current.data?.nombre_completo).toBe(fixturePerfilUsuario.nombre_completo)
  })

  it('no_disponible solo con 404 (servidor sin la personalización)', async () => {
    server.use(http.get(PERFIL_URL, () => new HttpResponse('<h1>Not Found</h1>', { status: 404, headers: { 'Content-Type': 'text/html' } })))
    const { wrapper } = envoltorio()
    const { result } = renderHook(() => usePerfil(), { wrapper })
    await waitFor(() => expect(result.current.disponibilidad).toBe('no_disponible'))
  })

  it.each([401, 403, 500])('un %i es un error y no se confunde con "no disponible"', async (status) => {
    server.use(http.get(PERFIL_URL, () => HttpResponse.json({ detail: 'x' }, { status })))
    const { wrapper } = envoltorio()
    const { result } = renderHook(() => usePerfil(), { wrapper })
    // Un 5xx se reintenta una vez (≈1 s) antes de darse por fallido.
    await waitFor(() => expect(result.current.disponibilidad).toBe('error'), { timeout: 4000 })
    expect(result.current.error?.error.status).toBe(status)
  })
})

describe('perfil: fotografía y cambios', () => {
  it('descarga la foto con autenticación y la expone como URL de objeto; una versión nueva libera la anterior', async () => {
    const crear = vi.spyOn(URL, 'createObjectURL')
    const revocar = vi.spyOn(URL, 'revokeObjectURL')
    let peticiones = 0
    server.use(
      http.get(FOTO_URL, () => {
        peticiones += 1
        return new HttpResponse(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/webp' } })
      }),
    )
    const { wrapper } = envoltorio()
    const v1 = { ...fixturePerfilUsuario, foto: { version: 1, url: '/api/v1/auth/perfil/foto/?v=1' } }
    const { result, rerender } = renderHook(({ perfil }) => useFotoPerfil(perfil), {
      wrapper,
      initialProps: { perfil: v1 },
    })
    await waitFor(() => expect(result.current.data).toMatch(/^blob:/))
    const primera = result.current.data

    rerender({ perfil: { ...v1, foto: { version: 2, url: '/api/v1/auth/perfil/foto/?v=2' } } })
    await waitFor(() => expect(result.current.data).not.toBe(primera))
    expect(peticiones).toBe(2)
    expect(revocar).toHaveBeenCalledWith(primera)
    crear.mockRestore()
    revocar.mockRestore()
  })

  it('sin foto no se pide nada', () => {
    const { wrapper } = envoltorio()
    const { result } = renderHook(() => useFotoPerfil({ ...fixturePerfilUsuario, foto: null }), { wrapper })
    expect(result.current.fetchStatus).toBe('idle')
  })

  it('personalizar (accesorio y banner) actualiza la caché compartida (todas las vistas)', async () => {
    let cuerpo: unknown
    server.use(
      http.patch(PERFIL_URL, async ({ request }) => {
        cuerpo = await request.json()
        return HttpResponse.json({ ...fixturePerfilUsuario, accesorio: 'graduacion', banner: 'graduacion' })
      }),
    )
    const { wrapper } = envoltorio()
    const { result } = renderHook(() => ({ perfil: usePerfil(), cambiar: usePersonalizarPerfil() }), { wrapper })
    await waitFor(() => expect(result.current.perfil.isSuccess).toBe(true))

    await act(() => result.current.cambiar.mutateAsync({ accesorio: 'graduacion', banner: 'graduacion' }))

    expect(cuerpo).toEqual({ accesorio: 'graduacion', banner: 'graduacion' })
    expect(result.current.perfil.data).toMatchObject({ accesorio: 'graduacion', banner: 'graduacion' })
  })

  it('quitar la foto actualiza la caché', async () => {
    server.use(http.delete(FOTO_URL, () => HttpResponse.json({ ...fixturePerfilUsuario, foto: null })))
    const { wrapper, queryClient } = envoltorio()
    queryClient.setQueryData(['perfil'], { ...fixturePerfilUsuario, foto: { version: 3, url: '/x?v=3' } })
    const { result } = renderHook(() => useQuitarFotoPerfil(), { wrapper })

    await act(() => result.current.mutateAsync())

    expect(queryClient.getQueryData<typeof fixturePerfilUsuario>(['perfil'])?.foto).toBeNull()
  })
})
