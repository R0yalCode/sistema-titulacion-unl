import type { UseQueryResult } from '@tanstack/react-query'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HttpResponse, delay, http } from 'msw'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ChecklistItem } from '@/api/endpoints/checklist'
import { ApiRequestError } from '@/api/errors'
import { fixtureChecklist } from '@/mocks/fixtures'
import { server } from '@/test/server'
import { TEXTO_CONFIRMACION_REVISION } from '@/components/ui/ConfirmacionRevision'
import { adaptadorPdfjs } from '@/lib/pdf/adaptadorPdfjs'
import { confirmarRevision } from '@/test/revision'
import { ChecklistSection } from './ChecklistSection'

type Query = UseQueryResult<ChecklistItem[], ApiRequestError>

function renderSection(query: Query, roles: string[] = ['SECRETARIO_ABOGADO']) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <ChecklistSection esPropietario estadoExpediente="EN_VERIFICACION" expedienteId="exp-1" peticiones={[]} query={query} roles={roles} />
    </QueryClientProvider>,
  )
}

describe('ChecklistSection', () => {
  it('muestra el panel informativo si el rol no está autorizado, sin consultar la query', () => {
    const query = { isError: false, isLoading: true } as unknown as Query
    renderSection(query, ['ESTUDIANTE'])

    expect(screen.getByText('No disponible para su rol')).toBeInTheDocument()
  })

  it('muestra el indicador de carga', () => {
    const query = { isError: false, isLoading: true } as unknown as Query
    renderSection(query)

    expect(screen.getByRole('status')).toHaveTextContent('Cargando checklist…')
  })

  it('muestra ForbiddenState ante un 403 real', () => {
    const query = {
      isError: true,
      isLoading: false,
      error: new ApiRequestError({ status: 403, code: 'FORBIDDEN', message: 'Prohibido', isNetworkError: false, isTimeout: false }),
      refetch: vi.fn(),
    } as unknown as Query
    renderSection(query)

    expect(screen.getByRole('status')).toHaveTextContent('Acceso restringido')
  })

  it('permite reintentar ante un error de servidor', async () => {
    const refetch = vi.fn()
    const query = {
      isError: true,
      isLoading: false,
      error: new ApiRequestError({ status: 500, code: 'INTERNAL_SERVER_ERROR', message: 'Error', isNetworkError: false, isTimeout: false }),
      refetch,
    } as unknown as Query
    const user = userEvent.setup()
    renderSection(query)

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('muestra un mensaje cuando el expediente no tiene checklist registrado', () => {
    const query = { isError: false, isLoading: false, data: [] } as unknown as Query
    renderSection(query)

    expect(screen.getByText('Este expediente no tiene checklist registrado todavía.')).toBeInTheDocument()
  })

  describe('subsanación con progreso real (M4)', () => {
    const SUBSANAR_URL = '*/api/v1/checklist/:id/subsanar/'
    const OBSERVADO = { ...fixtureChecklist[0]!, estado_verificacion: 'OBSERVADO' as const }

    function renderObservado() {
      const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
      const query = { isError: false, isLoading: false, data: [OBSERVADO] } as unknown as Query
      return render(
        <QueryClientProvider client={queryClient}>
          <ChecklistSection esPropietario estadoExpediente="OBSERVADA" expedienteId="exp-1" peticiones={[]} query={query} roles={['ADMINISTRADOR']} />
        </QueryClientProvider>,
      )
    }

    function pdf(nombre: string): File {
      return new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])], nombre, { type: 'application/pdf' })
    }

    it('sube tras revisar y confirmar, muestra el progreso y confirma solo con el 201', async () => {
      const user = userEvent.setup()
      server.use(
        http.post(SUBSANAR_URL, async () => {
          await delay(120)
          return HttpResponse.json({ id: 'doc-9', version: 2, es_vigente: true }, { status: 201 })
        }),
      )
      const { container } = renderObservado()

      await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, pdf('subsanacion.pdf'))
      await confirmarRevision(user, document.body)
      await user.click(screen.getByRole('button', { name: 'Enviar subsanación' }))

      const tarjeta = await screen.findByRole('group', { name: 'Archivo subsanacion.pdf' })
      expect(await within(tarjeta).findByRole('progressbar')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Seleccionar archivo' })).toBeDisabled()
      expect(await within(tarjeta).findByText('Subido correctamente')).toBeInTheDocument()
    })

    it('un error real (INC-21: 500) se muestra en la tarjeta y "Reintentar" reenvía el archivo', async () => {
      const user = userEvent.setup()
      let llamadas = 0
      server.use(
        http.post(SUBSANAR_URL, () => {
          llamadas += 1
          return llamadas === 1
            ? HttpResponse.json({ detail: 'La subsanación no está permitida.' }, { status: 500 })
            : HttpResponse.json({ id: 'doc-9', version: 2, es_vigente: true }, { status: 201 })
        }),
      )
      const { container } = renderObservado()

      await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, pdf('subsanacion.pdf'))
      await confirmarRevision(user, document.body)
      await user.click(screen.getByRole('button', { name: 'Enviar subsanación' }))
      const tarjeta = await screen.findByRole('group', { name: 'Archivo subsanacion.pdf' })
      expect(await within(tarjeta).findByText('No se pudo subir')).toBeInTheDocument()
      expect(within(tarjeta).getByRole('alert')).not.toBeEmptyDOMElement()

      await user.click(within(tarjeta).getByRole('button', { name: 'Reintentar' }))

      expect(await within(tarjeta).findByText('Subido correctamente')).toBeInTheDocument()
      expect(llamadas).toBe(2)
    })

    it('tras un error, "Quitar archivo" lo descarta y limpia el error', async () => {
      const user = userEvent.setup()
      server.use(http.post(SUBSANAR_URL, () => HttpResponse.json({ detail: 'Error.' }, { status: 500 })))
      const { container } = renderObservado()

      await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, pdf('subsanacion.pdf'))
      await confirmarRevision(user, document.body)
      await user.click(screen.getByRole('button', { name: 'Enviar subsanación' }))
      const tarjeta = await screen.findByRole('group', { name: 'Archivo subsanacion.pdf' })
      await within(tarjeta).findByText('No se pudo subir')

      await user.click(within(tarjeta).getByRole('button', { name: 'Quitar archivo' }))
      await user.click(screen.getByRole('button', { name: 'Sí, quitar archivo' }))
      const tiras = screen.getByTestId('file-shredder').querySelectorAll('span[class*="strip"]')
      tiras[tiras.length - 1]?.dispatchEvent(new Event('animationend'))

      await waitFor(() => expect(screen.queryByText('subsanacion.pdf')).not.toBeInTheDocument())
      // Solo queda el aviso institucional, siempre visible en la columna de revisión.
      expect(screen.queryByText('Error.')).not.toBeInTheDocument()
      expect(screen.getByRole('alert')).toHaveTextContent('IMPORTANTE:')
    })

    it('P4: elegir el archivo ya no lo envía; sin confirmación "Enviar subsanación" sigue bloqueado', async () => {
      const user = userEvent.setup()
      let llamadas = 0
      server.use(
        http.post(SUBSANAR_URL, () => {
          llamadas += 1
          return HttpResponse.json({ id: 'doc-9', version: 2, es_vigente: true }, { status: 201 })
        }),
      )
      const { container } = renderObservado()

      await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, pdf('subsanacion.pdf'))
      expect(await screen.findByRole('region', { name: /Vista previa: subsanacion\.pdf/ })).toBeInTheDocument()
      const enviar = screen.getByRole('button', { name: 'Enviar subsanación' })
      expect(enviar).toBeDisabled()
      expect(llamadas).toBe(0)

      await confirmarRevision(user)
      await waitFor(() => expect(enviar).toBeEnabled())
      await user.click(enviar)
      await waitFor(() => expect(llamadas).toBe(1))
    })

    it('distribución lateral (V-04): estado vacío, visor con aviso debajo y envío bloqueado sin confirmación', async () => {
      const user = userEvent.setup()
      const { container } = renderObservado()

      const seccion = screen.getByRole('region', { name: `Subsanación: ${OBSERVADO.requisito_nombre}` })
      const enviar = within(seccion).getByRole('button', { name: 'Enviar subsanación' })
      expect(within(seccion).getByText('Todavía no ha seleccionado un documento')).toBeInTheDocument()
      expect(within(seccion).getByRole('checkbox', { name: TEXTO_CONFIRMACION_REVISION })).toBeDisabled()
      expect(enviar).toBeDisabled()

      await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, pdf('primero.pdf'))
      const visor = await within(seccion).findByRole('region', { name: /Vista previa: primero\.pdf/ })
      const bloqueVisor = visor.closest('[class*="visor"]') as HTMLElement
      expect(bloqueVisor.nextElementSibling).toHaveTextContent('IMPORTANTE:')
      await confirmarRevision(user, seccion)
      await waitFor(() => expect(enviar).toBeEnabled())

      // Otro archivo: la confirmación se reinicia y el envío vuelve a bloquearse.
      await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, pdf('segundo.pdf'))
      await within(seccion).findByRole('region', { name: /Vista previa: segundo\.pdf/ })
      expect(within(seccion).getByRole('checkbox', { name: TEXTO_CONFIRMACION_REVISION })).not.toBeChecked()
      expect(enviar).toBeDisabled()
    })

    it('quitar en V-04: "No" conserva el archivo; "Sí" lo tritura, libera el visor y reinicia la revisión', async () => {
      const destruir = vi.fn(async () => undefined)
      const abrir = vi.spyOn(adaptadorPdfjs, 'abrir').mockResolvedValue({
        numPaginas: 1,
        tamanioPagina: async () => ({ ancho: 595, alto: 842 }),
        renderizarPagina: async () => undefined,
        destruir,
      })
      const user = userEvent.setup()
      const { container } = renderObservado()
      const seccion = screen.getByRole('region', { name: `Subsanación: ${OBSERVADO.requisito_nombre}` })

      await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, pdf('subsanacion.pdf'))
      await confirmarRevision(user, seccion)

      await user.click(within(seccion).getByRole('button', { name: 'Quitar archivo' }))
      await user.click(screen.getByRole('button', { name: 'No, conservar archivo' }))
      expect(within(seccion).getByRole('checkbox', { name: TEXTO_CONFIRMACION_REVISION })).toBeChecked()
      expect(destruir).not.toHaveBeenCalled()

      await user.click(within(seccion).getByRole('button', { name: 'Quitar archivo' }))
      await user.click(screen.getByRole('button', { name: 'Sí, quitar archivo' }))
      const tiras = screen.getByTestId('file-shredder').querySelectorAll('span[class*="strip"]')
      tiras[tiras.length - 1]?.dispatchEvent(new Event('animationend'))

      await waitFor(() => expect(within(seccion).queryByText('subsanacion.pdf')).not.toBeInTheDocument())
      await waitFor(() => expect(destruir).toHaveBeenCalled())
      expect(within(seccion).getByRole('checkbox', { name: TEXTO_CONFIRMACION_REVISION })).not.toBeChecked()
      expect(within(seccion).getByRole('button', { name: 'Enviar subsanación' })).toBeDisabled()
      abrir.mockRestore()
    })
  })
})
