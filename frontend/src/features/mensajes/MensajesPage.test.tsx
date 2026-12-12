import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import type { Mensaje, Participante } from '@/api/endpoints/mensajes'
import { server } from '@/test/server'
import MensajesPage, { type EstadoRedactar } from './MensajesPage'

const RUTA = '*/api/v1/mensajes/'
const YO: Participante = { id: 'yo', nombre: 'Rosa Cueva', roles: ['SECRETARIA_CARRERA'] }
const ANA: Participante = { id: 'ana', nombre: 'Ana Pérez', roles: ['ESTUDIANTE'] }
const LUIS: Participante = { id: 'luis', nombre: 'Luis Muñoz', roles: ['DECANO'] }

let mensajes: Mensaje[]

function mensaje(datos: Partial<Mensaje> & { id: string }): Mensaje {
  return {
    conversacion: 'c-1',
    remitente: ANA,
    destinatario: YO,
    propio: false,
    asunto: 'Certificado de idioma',
    cuerpo: 'Buenos días.\n¿Ya está listo?',
    enviado_en: '2026-12-12T15:00:00Z',
    leido_en: null,
    ...datos,
  }
}

/** Servidor mínimo con estado: lo que se envía o se marca queda guardado. */
beforeEach(() => {
  mensajes = [mensaje({ id: 'm-1' })]
  server.use(
    http.get(`${RUTA}destinatarios/`, ({ request }) => {
      const q = new URL(request.url).searchParams.get('q')?.toLowerCase() ?? ''
      const results = [ANA, LUIS].filter((p) => p.nombre.toLowerCase().includes(q))
      return HttpResponse.json({ count: results.length, next: null, previous: null, results })
    }),
    http.get(RUTA, ({ request }) => {
      const enviados = new URL(request.url).searchParams.get('carpeta') === 'enviados'
      const results = mensajes.filter((m) => m.propio === enviados).reverse()
      return HttpResponse.json({ count: results.length, next: null, previous: null, results })
    }),
    http.get(`${RUTA}:id/conversacion/`, ({ params }) => {
      const abierto = mensajes.find((m) => m.id === params.id)
      return abierto
        ? HttpResponse.json(mensajes.filter((m) => m.conversacion === abierto.conversacion))
        : HttpResponse.json({ detail: 'No encontrado.' }, { status: 404 })
    }),
    http.patch(`${RUTA}:id/`, async ({ params, request }) => {
      const { leido } = (await request.json()) as { leido: boolean }
      mensajes = mensajes.map((m) => (m.id === params.id ? { ...m, leido_en: leido ? '2026-12-12T16:00:00Z' : null } : m))
      return HttpResponse.json(mensajes.find((m) => m.id === params.id))
    }),
    http.post(`${RUTA}:id/responder/`, async ({ request }) => {
      const { cuerpo } = (await request.json()) as { cuerpo: string }
      const nuevo = mensaje({ id: 'm-2', remitente: YO, destinatario: ANA, propio: true, cuerpo, asunto: 'Re: Certificado de idioma' })
      mensajes = [...mensajes, nuevo]
      return HttpResponse.json(nuevo, { status: 201 })
    }),
    http.post(RUTA, async ({ request }) => {
      const datos = (await request.json()) as { destinatario: string; asunto: string; cuerpo: string }
      const destinatario = [ANA, LUIS].find((p) => p.id === datos.destinatario)!
      const nuevo = mensaje({ ...datos, id: 'm-9', conversacion: 'c-9', remitente: YO, destinatario, propio: true })
      mensajes = [...mensajes, nuevo]
      return HttpResponse.json(nuevo, { status: 201 })
    }),
  )
})

function renderEn(ruta: string, state?: EstadoRedactar) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[{ pathname: ruta, state }]}>
        <Routes>
          <Route element={<MensajesPage />} path="/mensajes/:id?" />
          <Route element={<MensajesPage />} path="/estudiante/mensajes/:id?" />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('MensajesPage', () => {
  it('la bandeja muestra remitente, rol, asunto, fecha y lo pendiente', async () => {
    const { container } = renderEn('/mensajes')
    const fila = within(await screen.findByRole('list', { name: 'Mensajes recibidos' })).getByRole('link')
    expect(fila).toHaveTextContent('Ana Pérez')
    expect(fila).toHaveTextContent('Estudiante')
    expect(fila).toHaveTextContent('Certificado de idioma')
    expect(fila).toHaveTextContent('Sin leer')
    expect(fila).toHaveTextContent('12/12/2026')
    expect(fila).not.toHaveTextContent('¿Ya está listo?')
    expect(fila).toHaveAttribute('href', '/mensajes/m-1')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('abrir un mensaje lo marca como leído y permite responder en la misma conversación', async () => {
    const user = userEvent.setup()
    const { container } = renderEn('/mensajes/m-1')

    const historial = await screen.findByRole('list', { name: 'Historial de la conversación' })
    expect(within(historial).getByText(/¿Ya está listo\?/)).toBeInTheDocument()
    await waitFor(() => expect(mensajes[0]!.leido_en).not.toBeNull())
    await waitFor(() => expect(screen.queryByText('Sin leer')).not.toBeInTheDocument())

    const responder = screen.getByRole('button', { name: 'Responder' })
    expect(responder).toBeDisabled()
    await user.type(screen.getByLabelText('Responder a Ana Pérez'), 'Mañana estará cargado.')
    await user.click(responder)

    expect(await within(historial).findByText('Mañana estará cargado.')).toBeInTheDocument()
    expect(within(historial).getByText('Usted')).toBeInTheDocument()
    expect(within(historial).getByText('Sin leer todavía')).toBeInTheDocument()
    expect(screen.getByLabelText('Responder a Ana Pérez')).toHaveValue('')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('«Dejar pendiente» vuelve a la bandeja y el mensaje queda sin leer', async () => {
    const user = userEvent.setup()
    renderEn('/mensajes/m-1')
    await waitFor(() => expect(mensajes[0]!.leido_en).not.toBeNull())
    await user.click(screen.getByRole('button', { name: 'Dejar pendiente' }))
    expect(await screen.findByText('Ningún mensaje abierto')).toBeInTheDocument()
    expect(await screen.findByText('Sin leer')).toBeInTheDocument()
    expect(mensajes[0]!.leido_en).toBeNull()
  })

  it('busca un compañero, muestra su rol, envía y abre la conversación en Enviados', async () => {
    const user = userEvent.setup()
    renderEn('/estudiante/mensajes')
    await user.click(screen.getByRole('button', { name: 'Nuevo mensaje' }))
    const dialogo = screen.getByRole('dialog', { name: 'Nuevo mensaje' })
    const enviar = within(dialogo).getByRole('button', { name: 'Enviar mensaje' })
    expect(enviar).toBeDisabled()

    await user.type(within(dialogo).getByRole('searchbox', { name: /^Para/ }), 'muñ')
    await waitFor(() => expect(within(dialogo).queryByRole('button', { name: /Ana Pérez/ })).not.toBeInTheDocument())
    expect(await axe(dialogo)).toHaveNoViolations()
    await user.click(await within(dialogo).findByRole('button', { name: /Luis Muñoz.*Decanato/ }))
    await user.type(within(dialogo).getByLabelText(/^Asunto/), 'Consulta')
    await user.type(within(dialogo).getByLabelText(/^Mensaje/), 'Hola')
    await user.click(enviar)

    expect(await screen.findByRole('heading', { level: 2, name: 'Consulta' })).toBeInTheDocument()
    const enviados = await screen.findByRole('list', { name: 'Mensajes enviados', hidden: true })
    expect(within(enviados).getByRole('link', { hidden: true })).toHaveAttribute('href', '/estudiante/mensajes/m-9?carpeta=enviados')
    expect(mensajes.at(-1)).toMatchObject({ destinatario: LUIS, asunto: 'Consulta', cuerpo: 'Hola' })
  })

  it('abre el mensaje ya dirigido al estudiante y conserva lo escrito si falla el envío', async () => {
    const user = userEvent.setup()
    server.use(
      http.post(RUTA, () =>
        HttpResponse.json(
          { detail: 'No se puede escribir a ese usuario.', code: 'destinatario_no_disponible' },
          { status: 400 },
        ),
      ),
    )
    renderEn('/mensajes', { redactar: { para: ANA, asunto: 'EXP-2026-0001' } })
    const dialogo = screen.getByRole('dialog', { name: 'Nuevo mensaje' })
    expect(within(dialogo).getByText('Ana Pérez')).toBeInTheDocument()
    expect(within(dialogo).getByLabelText(/^Asunto/)).toHaveValue('EXP-2026-0001')
    await user.type(within(dialogo).getByLabelText(/^Mensaje/), 'Falta un documento')
    await user.click(within(dialogo).getByRole('button', { name: 'Enviar mensaje' }))
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('No se puede escribir a ese usuario.')
    expect(within(dialogo).getByLabelText(/^Mensaje/)).toHaveValue('Falta un documento')
  })

  it('un mensaje ajeno no se muestra', async () => {
    renderEn('/mensajes/de-otro')
    expect(await screen.findByText('Mensaje no encontrado')).toBeInTheDocument()
  })
})
