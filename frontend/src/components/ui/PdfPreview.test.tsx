import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { ErrorPrevisualizacionPdf, type DocumentoPdf } from '@/lib/pdf/motorPdf'
import { PdfPreview } from './PdfPreview'

function pdf(nombre = 'acta.pdf'): File {
  return new File(['%PDF-1.7'], nombre, { type: 'application/pdf' })
}

function documentoFalso(numPaginas: number) {
  const doc = {
    numPaginas,
    tamanioPagina: vi.fn(async () => ({ ancho: 595, alto: 842 })),
    renderizarPagina: vi.fn(async () => undefined),
    destruir: vi.fn(async () => undefined),
  } satisfies DocumentoPdf
  return doc
}

function ultimaLlamada(doc: ReturnType<typeof documentoFalso>) {
  const llamadas = doc.renderizarPagina.mock.calls as unknown as [
    number,
    HTMLCanvasElement,
    number,
  ][]
  return llamadas[llamadas.length - 1] as [number, HTMLCanvasElement, number]
}

describe('PdfPreview', () => {
  it('muestra el nombre, el número de páginas y avisa cuando la vista previa está lista', async () => {
    const doc = documentoFalso(3)
    const onEstadoChange = vi.fn()
    render(
      <PdfPreview abrirDocumento={async () => doc} file={pdf()} onEstadoChange={onEstadoChange} />,
    )

    expect(screen.getByRole('region', { name: /Vista previa: acta\.pdf/ })).toBeInTheDocument()
    expect(onEstadoChange).toHaveBeenCalledWith('cargando')
    expect(await screen.findByText('Página 1 de 3')).toBeInTheDocument()
    await waitFor(() => expect(onEstadoChange).toHaveBeenLastCalledWith('lista'))
    expect(screen.getByRole('img', { name: 'Página 1 de 3 de acta.pdf' })).toBeInTheDocument()
  })

  it('navega entre páginas con los botones y respeta los límites', async () => {
    const user = userEvent.setup()
    const doc = documentoFalso(3)
    render(<PdfPreview abrirDocumento={async () => doc} file={pdf()} />)
    await screen.findByText('Página 1 de 3')

    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Página siguiente' }))
    expect(screen.getByText('Página 2 de 3')).toBeInTheDocument()
    await waitFor(() => expect(ultimaLlamada(doc)[0]).toBe(2))
    await user.click(screen.getByRole('button', { name: 'Página siguiente' }))
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeDisabled()
  })

  it('se maneja con el teclado: flechas, Inicio/Fin, + y −', async () => {
    const user = userEvent.setup()
    const doc = documentoFalso(4)
    render(<PdfPreview abrirDocumento={async () => doc} file={pdf()} />)
    await screen.findByText('Página 1 de 4')

    const lienzo = screen.getByRole('region', { name: /Documento acta\.pdf/ })
    lienzo.focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByText('Página 2 de 4')).toBeInTheDocument()
    await user.keyboard('{End}')
    expect(screen.getByText('Página 4 de 4')).toBeInTheDocument()
    await user.keyboard('{Home}')
    expect(screen.getByText('Página 1 de 4')).toBeInTheDocument()

    await user.keyboard('+')
    expect(screen.getByText('125 %')).toBeInTheDocument()
    await user.keyboard('-')
    expect(screen.getByText('100 %')).toBeInTheDocument()
  })

  it('el zoom re-renderiza a la nueva escala y "Ajustar al ancho" vuelve al modo ajustado', async () => {
    const user = userEvent.setup()
    const doc = documentoFalso(1)
    render(<PdfPreview abrirDocumento={async () => doc} file={pdf()} />)
    await screen.findByText('Página 1 de 1')
    const ajustar = screen.getByRole('button', { name: 'Ajustar al ancho' })
    expect(ajustar).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Acercar' }))
    await user.click(screen.getByRole('button', { name: 'Acercar' }))
    expect(screen.getByText('150 %')).toBeInTheDocument()
    await waitFor(() => expect(ultimaLlamada(doc)[2]).toBe(1.5))
    expect(ajustar).toHaveAttribute('aria-pressed', 'false')

    await user.click(ajustar)
    expect(ajustar).toHaveAttribute('aria-pressed', 'true')
  })

  it('"Ajustar al ancho" en un contenedor estrecho baja del 50 % para no desbordar en horizontal', async () => {
    const ancho = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(271)
    const user = userEvent.setup()
    render(<PdfPreview abrirDocumento={async () => documentoFalso(1)} file={pdf()} />)
    await screen.findByText('Página 1 de 1')

    // (271 − 24) / 595 = 0,415 → 41 %: la página cabe en el lienzo.
    expect(await screen.findByText('41 %')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Alejar' })).toBeDisabled()
    // El zoom manual vuelve al rango 50–300 %.
    await user.click(screen.getByRole('button', { name: 'Acercar' }))
    expect(screen.getByText('66 %')).toBeInTheDocument()
    ancho.mockRestore()
  })

  it('limita el zoom entre 50 % y 300 %', async () => {
    const user = userEvent.setup()
    render(<PdfPreview abrirDocumento={async () => documentoFalso(1)} file={pdf()} />)
    await screen.findByText('Página 1 de 1')
    for (let i = 0; i < 3; i += 1) {
      await user.click(screen.getByRole('button', { name: 'Alejar' }))
    }
    expect(screen.getByText('50 %')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Alejar' })).toBeDisabled()
  })

  it('un PDF protegido o dañado muestra el error y no se da por listo', async () => {
    const onEstadoChange = vi.fn()
    render(
      <PdfPreview
        abrirDocumento={async () => Promise.reject(new ErrorPrevisualizacionPdf('protegido'))}
        file={pdf('secreto.pdf')}
        onEstadoChange={onEstadoChange}
      />,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(/protegido con contraseña/)
    expect(onEstadoChange).toHaveBeenLastCalledWith(
      'error',
      expect.objectContaining({ codigo: 'protegido' }),
    )
    expect(onEstadoChange).not.toHaveBeenCalledWith('lista')
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
  })

  it('un fallo al dibujar la página también se informa como error', async () => {
    const doc = documentoFalso(1)
    doc.renderizarPagina.mockRejectedValueOnce(new Error('canvas'))
    const onEstadoChange = vi.fn()
    render(
      <PdfPreview abrirDocumento={async () => doc} file={pdf()} onEstadoChange={onEstadoChange} />,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(/No se pudo generar la vista previa/)
    expect(onEstadoChange).not.toHaveBeenCalledWith('lista')
  })

  it('libera el documento al cambiar de archivo y al desmontarse', async () => {
    const primero = documentoFalso(1)
    const segundo = documentoFalso(2)
    const abrir = vi.fn(async (archivo: File) => (archivo.name === 'a.pdf' ? primero : segundo))
    const { rerender, unmount } = render(<PdfPreview abrirDocumento={abrir} file={pdf('a.pdf')} />)
    await screen.findByText('Página 1 de 1')

    rerender(<PdfPreview abrirDocumento={abrir} file={pdf('b.pdf')} />)
    expect(await screen.findByText('Página 1 de 2')).toBeInTheDocument()
    expect(primero.destruir).toHaveBeenCalledOnce()

    unmount()
    expect(segundo.destruir).toHaveBeenCalledOnce()
  })

  it('"Cerrar vista previa" avisa al consumidor', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <PdfPreview abrirDocumento={async () => documentoFalso(1)} file={pdf()} onClose={onClose} />,
    )
    await user.click(screen.getByRole('button', { name: 'Cerrar vista previa' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('no tiene violaciones de accesibilidad', async () => {
    const { container } = render(
      <PdfPreview
        abrirDocumento={async () => documentoFalso(2)}
        file={pdf()}
        onClose={() => undefined}
      />,
    )
    await screen.findByText('Página 1 de 2')
    expect(await axe(container)).toHaveNoViolations()
  })
})
