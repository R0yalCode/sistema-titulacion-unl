import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import type { NotificacionInterna } from '@/api/endpoints/notificaciones'
import { AuthContext, type AuthContextValue } from '@/auth/AuthContext'
import { renderWithProviders } from '@/test/renderWithProviders'
import { server } from '@/test/server'
import NotificacionesPage from './NotificacionesPage'
import { destinoAviso } from './presentacion'

const URL_LISTA = '*/api/v1/notificaciones/'

function aviso(datos: Partial<NotificacionInterna> & { id: string; titulo: string }): NotificacionInterna {
  return {
    tipo: 'INFORMATIVA',
    categoria: 'INFORMATIVA',
    pendiente: false,
    atendida_en: null,
    mensaje_interno: null,
    expediente: 'exp-1',
    expediente_numero: 'EXP-2026-0001',
    peticion: null,
    peticion_requisito_nombre: null,
    mensaje: 'Detalle',
    leida: false,
    fecha_creacion: '2026-12-12T15:30:00Z',
    ...datos,
  }
}

const MENSAJE = aviso({
  id: 'n-1',
  titulo: 'Mensaje de Rosa Cueva',
  mensaje: 'Documentos del trámite',
  tipo: 'MENSAJE_RECIBIDO',
  categoria: 'MENSAJE',
  mensaje_interno: 'msj-9',
  expediente: null,
  expediente_numero: null,
})
const SOLICITUD = aviso({
  id: 'n-2',
  titulo: 'Solicitud por atender: Idioma B1',
  tipo: 'SOLICITUD_EMISION',
  categoria: 'DOCUMENTO',
  pendiente: true,
  peticion: 'pet-3',
})
const REVISION = aviso({
  id: 'n-3',
  titulo: 'Documentos pendientes de revisión',
  tipo: 'REVISAR_REQUISITOS',
  categoria: 'TAREA',
  pendiente: true,
  leida: true,
})
const ATENDIDA = aviso({
  id: 'n-4',
  titulo: 'Expediente pendiente de verificación',
  tipo: 'INICIAR_VERIFICACION',
  categoria: 'TAREA',
  atendida_en: '2026-12-12T16:00:00Z',
  leida: true,
})
const INFORMACION = aviso({ id: 'n-5', titulo: 'Verificación iniciada', leida: true })
const TODOS = [MENSAJE, SOLICITUD, REVISION, ATENDIDA, INFORMACION]

function renderPagina(avisos: NotificacionInterna[], rol = 'SECRETARIA_CARRERA') {
  server.use(http.get(URL_LISTA, () => HttpResponse.json({ results: avisos })))
  const auth = {
    user: { cedula: '9900000001', roles: [rol] },
    isAuthenticated: true,
    isLoading: false,
  } as unknown as AuthContextValue
  return renderWithProviders(
    <AuthContext.Provider value={auth}>
      <NotificacionesPage />
    </AuthContext.Provider>,
  )
}

const titulos = () => screen.getAllByRole('listitem').map((li) => within(li).getAllByRole('link')[0]!.getAttribute('aria-label'))

describe('NotificacionesPage', () => {
  it('abre en lo que espera respuesta; cada aviso dice qué hacer y lleva a donde se hace', async () => {
    const { container } = renderPagina(TODOS)

    expect(await screen.findByText('3 avisos esperan su respuesta.')).toBeInTheDocument()
    expect(titulos()).toEqual([
      'Leer mensaje: Mensaje de Rosa Cueva',
      'Atender solicitud: Solicitud por atender: Idioma B1',
      'Revisar documentos: Documentos pendientes de revisión',
    ])
    expect(screen.getByRole('link', { name: /^Leer mensaje/ })).toHaveAttribute('href', '/mensajes/msj-9')
    expect(screen.getByRole('link', { name: /^Atender solicitud/ })).toHaveAttribute(
      'href',
      '/expedientes/exp-1/peticiones?atender=pet-3',
    )
    expect(screen.getByRole('link', { name: /^Revisar documentos/ })).toHaveAttribute('href', '/bandeja/exp-1')
    expect(screen.getAllByText('Sin leer')).toHaveLength(2)
    expect(screen.getByText('Tienes un mensaje pendiente de revisar')).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('las anteriores se consultan con los filtros; las atendidas lo indican', async () => {
    const user = userEvent.setup()
    renderPagina(TODOS)
    await user.click(await screen.findByRole('button', { name: 'Tareas 2' }))
    expect(titulos()).toHaveLength(2)
    expect(screen.getByText('Atendida')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Todas 5' }))
    expect(titulos()).toHaveLength(5)
    expect(screen.getByRole('button', { name: 'Todas 5' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('marcar como leída se guarda en el servidor; un mensaje solo se marca al abrirlo', async () => {
    const user = userEvent.setup()
    let marcada = ''
    renderPagina([MENSAJE, SOLICITUD])
    server.use(
      http.patch(`${URL_LISTA}:id/marcar-leida/`, ({ params }) => {
        marcada = String(params.id)
        server.use(http.get(URL_LISTA, () => HttpResponse.json({ results: [MENSAJE, { ...SOLICITUD, leida: true }] })))
        return HttpResponse.json({ ...SOLICITUD, leida: true })
      }),
    )
    expect(await screen.findAllByRole('button', { name: /^Marcar como leída/ })).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: /^Marcar como leída/ }))
    await waitFor(() => expect(marcada).toBe('n-2'))
    // Leída, pero la tarea sigue esperando.
    await waitFor(() => expect(screen.getAllByText('Sin leer')).toHaveLength(1))
    expect(screen.getByRole('link', { name: /^Atender solicitud/ })).toBeInTheDocument()
  })

  it('sin pendientes muestra todas; sin avisos lo explica', async () => {
    renderPagina([INFORMACION])
    expect(await screen.findByText('Está al día: nada espera su respuesta.')).toBeInTheDocument()
    expect(titulos()).toEqual(['Ver expediente: Verificación iniciada'])
  })

  it('sin ningún aviso', async () => {
    renderPagina([])
    expect(await screen.findByText('Todavía no tiene notificaciones.')).toBeInTheDocument()
  })

  it('un error ofrece reintentar', async () => {
    server.use(http.get(URL_LISTA, () => HttpResponse.json({ detail: 'x' }, { status: 500 })))
    const auth = { user: { cedula: '1', roles: ['DECANO'] }, isAuthenticated: true } as unknown as AuthContextValue
    renderWithProviders(
      <AuthContext.Provider value={auth}>
        <NotificacionesPage />
      </AuthContext.Provider>,
    )
    expect(await screen.findByRole('button', { name: /intentar/i })).toBeInTheDocument()
  })
})

describe('destinoAviso', () => {
  it('el estudiante se queda en su portal', () => {
    expect(destinoAviso(MENSAJE, true)).toBe('/estudiante/mensajes/msj-9')
    expect(destinoAviso(INFORMACION, true)).toBe('/expedientes/exp-1')
  })

  it('una solicitud ya atendida no vuelve a abrir el formulario', () => {
    expect(destinoAviso({ ...SOLICITUD, pendiente: false }, false)).toBe('/expedientes/exp-1/peticiones')
  })
})
