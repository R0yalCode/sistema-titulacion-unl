import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { adaptadorPdfjs } from '@/lib/pdf/adaptadorPdfjs'
import { TEXTO_CONFIRMACION_REVISION } from './ConfirmacionRevision'
import { FileUpload } from './FileUpload'

function makePdf(name: string, size = 100): File {
  const buffer = new ArrayBuffer(size)
  const view = new Uint8Array(buffer)
  const header = [0x25, 0x50, 0x44, 0x46, 0x2d]
  header.forEach((byte, index) => {
    view[index] = byte
  })
  return new File([buffer], name, { type: 'application/pdf' })
}

describe('FileUpload', () => {
  it('acepta un PDF válido: llama a onFileSelected y muestra nombre/tamaño', async () => {
    const user = userEvent.setup()
    const onFileSelected = vi.fn()
    const { container } = render(<FileUpload label="Documento" onFileSelected={onFileSelected} />)

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(input, makePdf('expediente.pdf'))

    expect(onFileSelected).toHaveBeenCalledOnce()
    expect(await screen.findByText(/expediente\.pdf/)).toBeInTheDocument()
  })

  it('rechaza un archivo inválido antes de entregarlo al consumidor y muestra el error', async () => {
    const user = userEvent.setup()
    const onFileSelected = vi.fn()
    const { container } = render(<FileUpload label="Documento" onFileSelected={onFileSelected} />)

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    // Extensión/MIME correctos (para que userEvent.upload no lo filtre por el
    // atributo accept) pero sin los magic bytes %PDF-: debe rechazarlo igual.
    const invalidFile = new File(['no es realmente un pdf'], 'documento.pdf', { type: 'application/pdf' })
    await user.upload(input, invalidFile)

    expect(await screen.findByRole('alert')).toHaveTextContent('no parece ser un PDF válido')
    expect(onFileSelected).not.toHaveBeenCalled()
  })

  it('avisa con onInvalidFile cuando el archivo elegido no es válido', async () => {
    const user = userEvent.setup()
    const onFileSelected = vi.fn()
    const onInvalidFile = vi.fn()
    const { container } = render(
      <FileUpload label="Documento" onFileSelected={onFileSelected} onInvalidFile={onInvalidFile} />,
    )

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(input, makePdf('valido.pdf'))
    await user.upload(input, new File(['texto'], 'otro.pdf', { type: 'application/pdf' }))

    expect(onFileSelected).toHaveBeenCalledTimes(1)
    expect(onInvalidFile).toHaveBeenCalledWith('El archivo no parece ser un PDF válido.')
  })

  it('es operable por teclado a través del botón "Seleccionar archivo"', async () => {
    const user = userEvent.setup()
    render(<FileUpload label="Documento" onFileSelected={() => undefined} />)

    await user.tab()
    expect(screen.getByRole('button', { name: 'Seleccionar archivo' })).toHaveFocus()
  })

  it('no presenta violaciones de accesibilidad', async () => {
    const { container } = render(<FileUpload hint="PDF, máximo 10 MB." label="Documento" onFileSelected={() => undefined} />)

    expect(await axe(container)).toHaveNoViolations()
  })

  it('acepta un PDF soltado por arrastrar y soltar (drag & drop)', async () => {
    const onFileSelected = vi.fn()
    render(<FileUpload label="Documento" onFileSelected={onFileSelected} />)

    const dropzone = screen.getByText('Arrastre un archivo PDF aquí o').parentElement as HTMLElement
    const file = makePdf('arrastrado.pdf')

    fireEvent.dragOver(dropzone, { dataTransfer: { files: [file] } })
    fireEvent.drop(dropzone, { dataTransfer: { files: [file] } })

    expect(await screen.findByText(/arrastrado\.pdf/)).toBeInTheDocument()
    expect(onFileSelected).toHaveBeenCalledOnce()
  })

  it('quita el estado "sobre la zona" al salir con dragLeave sin soltar', () => {
    render(<FileUpload label="Documento" onFileSelected={() => undefined} />)

    const dropzone = screen.getByText('Arrastre un archivo PDF aquí o').parentElement as HTMLElement
    fireEvent.dragOver(dropzone, { dataTransfer: { files: [] } })
    fireEvent.dragLeave(dropzone)

    expect(dropzone.className).not.toMatch(/dropzoneActive/)
  })

  it('muestra el archivo elegido como pendiente, con su tamaño', async () => {
    const user = userEvent.setup()
    const { container } = render(<FileUpload label="Documento" onFileSelected={() => undefined} />)
    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, makePdf('acta.pdf', 2048))

    expect(await screen.findByRole('group', { name: 'Archivo acta.pdf' })).toBeInTheDocument()
    expect(screen.getByText('Listo para subir')).toBeInTheDocument()
    expect(screen.getByText('2 KB')).toBeInTheDocument()
  })

  it('sin onFileRemoved no ofrece "Quitar archivo"', async () => {
    const user = userEvent.setup()
    const { container } = render(<FileUpload label="Documento" onFileSelected={() => undefined} />)
    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, makePdf('acta.pdf'))

    await screen.findByText('acta.pdf')
    expect(screen.queryByRole('button', { name: 'Quitar archivo' })).not.toBeInTheDocument()
  })

  it('quita el archivo con la trituradora: avisa al consumidor solo al terminar y devuelve el foco', async () => {
    const user = userEvent.setup()
    const onFileRemoved = vi.fn()
    const { container } = render(
      <FileUpload label="Documento" onFileRemoved={onFileRemoved} onFileSelected={() => undefined} />,
    )
    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, makePdf('acta.pdf'))

    await user.click(await screen.findByRole('button', { name: 'Quitar archivo' }))
    await user.click(screen.getByRole('button', { name: 'Sí, quitar archivo' }))

    const trituradora = screen.getByTestId('file-shredder')
    expect(screen.getByRole('status')).toHaveTextContent('Quitando acta.pdf…')
    expect(onFileRemoved).not.toHaveBeenCalled()
    // Mientras se tritura no se puede elegir otro archivo.
    expect(screen.getByRole('button', { name: 'Seleccionar archivo' })).toBeDisabled()

    const tiras = trituradora.querySelectorAll('span[class*="strip"]')
    fireEvent.animationEnd(tiras[tiras.length - 1] as HTMLElement)

    expect(onFileRemoved).toHaveBeenCalledOnce()
    expect(screen.queryByTestId('file-shredder')).not.toBeInTheDocument()
    expect(screen.queryByText('acta.pdf')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seleccionar archivo' })).toHaveFocus()
  })

  describe('confirmación antes de quitar el archivo', () => {
    async function elegirConQuitar(user: ReturnType<typeof userEvent.setup>) {
      const onFileRemoved = vi.fn()
      const utils = render(
        <FileUpload label="Documento" onFileRemoved={onFileRemoved} onFileSelected={() => undefined} />,
      )
      await user.upload(utils.container.querySelector('input[type="file"]') as HTMLInputElement, makePdf('acta.pdf'))
      const quitar = await screen.findByRole('button', { name: 'Quitar archivo' })
      return { ...utils, onFileRemoved, quitar }
    }

    it('"Quitar archivo" abre un alertdialog con el texto y los botones en el orden No → Sí', async () => {
      const user = userEvent.setup()
      const { quitar } = await elegirConQuitar(user)

      await user.click(quitar)

      const dialogo = screen.getByRole('alertdialog', { name: '¿Desea quitar este archivo?' })
      expect(dialogo).toHaveAccessibleDescription(
        'El documento seleccionado se retirará del formulario y tendrá que cargarlo nuevamente si desea continuar.',
      )
      const botones = within(dialogo).getAllByRole('button')
      expect(botones.map((boton) => boton.textContent)).toEqual(['No, conservar archivo', 'Sí, quitar archivo'])
      expect(botones[0]?.className).toMatch(/cancelarNeutro/)
      expect(botones[1]?.className).toMatch(/danger/)
      // El foco empieza en la opción segura.
      expect(botones[0]).toHaveFocus()
      expect(screen.queryByTestId('file-shredder')).not.toBeInTheDocument()
      expect(await axe(dialogo)).toHaveNoViolations()
    })

    it('"No, conservar archivo" cierra el diálogo, conserva el archivo y devuelve el foco', async () => {
      const user = userEvent.setup()
      const { quitar, onFileRemoved } = await elegirConQuitar(user)

      await user.click(quitar)
      await user.click(screen.getByRole('button', { name: 'No, conservar archivo' }))

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(screen.queryByTestId('file-shredder')).not.toBeInTheDocument()
      expect(screen.getByText('acta.pdf')).toBeInTheDocument()
      expect(onFileRemoved).not.toHaveBeenCalled()
      expect(screen.getByRole('button', { name: 'Quitar archivo' })).toHaveFocus()
    })

    it('Escape equivale a "No": nunca retira el archivo por accidente', async () => {
      const user = userEvent.setup()
      const { quitar, onFileRemoved } = await elegirConQuitar(user)

      await user.click(quitar)
      await user.keyboard('{Escape}')

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(screen.getByText('acta.pdf')).toBeInTheDocument()
      expect(onFileRemoved).not.toHaveBeenCalled()
    })

    it('con teclado: Tab recorre solo el diálogo y Enter en "Sí" inicia la trituradora', async () => {
      const user = userEvent.setup()
      const { quitar, onFileRemoved } = await elegirConQuitar(user)

      quitar.focus()
      await user.keyboard('{Enter}')
      await user.tab()
      expect(screen.getByRole('button', { name: 'Sí, quitar archivo' })).toHaveFocus()
      await user.tab()
      expect(screen.getByRole('button', { name: 'No, conservar archivo' })).toHaveFocus()
      await user.tab({ shift: true })
      await user.keyboard('{Enter}')

      const trituradora = screen.getByTestId('file-shredder')
      expect(onFileRemoved).not.toHaveBeenCalled()
      const tiras = trituradora.querySelectorAll('span[class*="strip"]')
      fireEvent.animationEnd(tiras[tiras.length - 1] as HTMLElement)
      expect(onFileRemoved).toHaveBeenCalledOnce()
    })
  })

  it('refleja el progreso real y no permite quitar ni cambiar el archivo mientras sube', async () => {
    const user = userEvent.setup()
    const { container, rerender } = render(
      <FileUpload label="Documento" onFileRemoved={() => undefined} onFileSelected={() => undefined} />,
    )
    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, makePdf('acta.pdf'))
    await screen.findByText('acta.pdf')

    rerender(
      <FileUpload
        label="Documento"
        onFileRemoved={() => undefined}
        onFileSelected={() => undefined}
        uploadState={{ status: 'cargando', percent: 64 }}
      />,
    )

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '64')
    expect(screen.queryByRole('button', { name: 'Quitar archivo' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seleccionar archivo' })).toBeDisabled()
  })

  it('en error muestra el mensaje real, permite reintentar y también quitar', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const { container, rerender } = render(
      <FileUpload label="Documento" onFileRemoved={() => undefined} onFileSelected={() => undefined} />,
    )
    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, makePdf('acta.pdf'))
    await screen.findByText('acta.pdf')

    rerender(
      <FileUpload
        label="Documento"
        onFileRemoved={() => undefined}
        onFileSelected={() => undefined}
        uploadState={{ status: 'error', errorMessage: 'No se pudo conectar con el servidor.', onRetry }}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor.')
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Quitar archivo' })).toBeEnabled()
  })

  describe('revisión obligatoria antes del envío (requireReview)', () => {
    function casilla() {
      return screen.getByRole('checkbox', { name: TEXTO_CONFIRMACION_REVISION })
    }

    async function elegir(user: ReturnType<typeof userEvent.setup>, container: HTMLElement, nombre: string) {
      await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, makePdf(nombre))
    }

    it('sin archivo: carga a un lado y, en la columna de revisión, un estado vacío sin vista previa ficticia', () => {
      const { container } = render(<FileUpload label="Documento" onFileSelected={() => undefined} requireReview />)

      const rejilla = container.querySelector('[class*="rejilla"]') as HTMLElement
      const [columnaCarga, columnaRevision] = Array.from(rejilla.children) as HTMLElement[]
      expect(within(columnaCarga as HTMLElement).getByRole('button', { name: 'Seleccionar archivo' })).toBeInTheDocument()
      expect(within(columnaRevision as HTMLElement).getByText('Todavía no ha seleccionado un documento')).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: /Vista previa/ })).not.toBeInTheDocument()
      // Aviso y casilla visibles desde el principio, sin marcar y bloqueados.
      expect(within(columnaRevision as HTMLElement).getByText(/Una vez enviado, el documento no podrá retirarse/)).toBeInTheDocument()
      expect(casilla()).not.toBeChecked()
      expect(casilla()).toBeDisabled()
    })

    it('con un PDF válido la vista previa ocupa la columna derecha y el aviso queda justo debajo del visor', async () => {
      const user = userEvent.setup()
      const { container } = render(<FileUpload label="Documento" onFileSelected={() => undefined} requireReview />)
      await elegir(user, container, 'acta.pdf')

      const rejilla = container.querySelector('[class*="rejilla"]') as HTMLElement
      const columnaRevision = rejilla.children[1] as HTMLElement
      const visor = await within(columnaRevision).findByRole('region', { name: /Vista previa: acta\.pdf/ })
      const bloqueVisor = visor.closest('[class*="visor"]') as HTMLElement
      // Orden en la columna: título, visor y, a continuación, aviso + casilla.
      expect(bloqueVisor.nextElementSibling).toHaveTextContent('IMPORTANTE:')
      expect(bloqueVisor.nextElementSibling).toContainElement(casilla())
      expect(within(rejilla.children[0] as HTMLElement).getByText(/acta\.pdf/)).toBeInTheDocument()
    })

    it('sin requireReview conserva una sola columna, sin aviso ni casilla', () => {
      const { container } = render(<FileUpload label="Documento" onFileSelected={() => undefined} />)
      expect(container.querySelector('[class*="rejilla"]')).toBeNull()
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    })

    it('muestra la vista previa local y el aviso; la casilla espera a que la vista previa esté lista', async () => {
      const user = userEvent.setup()
      const onReviewChange = vi.fn()
      const { container } = render(
        <FileUpload label="Documento" onFileSelected={() => undefined} onReviewChange={onReviewChange} requireReview />,
      )
      await elegir(user, container, 'acta.pdf')

      expect(await screen.findByRole('region', { name: /Vista previa: acta\.pdf/ })).toBeInTheDocument()
      expect(screen.getByText(/Una vez enviado, el documento no podrá retirarse/)).toBeInTheDocument()
      expect(casilla()).not.toBeChecked()
      await waitFor(() => expect(casilla()).toBeEnabled())

      await user.click(casilla())
      expect(casilla()).toBeChecked()
      await waitFor(() => expect(onReviewChange).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'acta.pdf' })))
    })

    it('al elegir otro archivo la confirmación se desmarca y se exige una nueva revisión', async () => {
      const user = userEvent.setup()
      const onReviewChange = vi.fn()
      const { container } = render(
        <FileUpload label="Documento" onFileSelected={() => undefined} onReviewChange={onReviewChange} requireReview />,
      )
      await elegir(user, container, 'primero.pdf')
      await waitFor(() => expect(casilla()).toBeEnabled())
      await user.click(casilla())

      await elegir(user, container, 'segundo.pdf')

      expect(await screen.findByRole('region', { name: /Vista previa: segundo\.pdf/ })).toBeInTheDocument()
      expect(casilla()).not.toBeChecked()
      expect(onReviewChange).toHaveBeenLastCalledWith(null)
    })

    it('si el PDF no se puede previsualizar (protegido) no se puede confirmar', async () => {
      const error = new Error('protegido')
      error.name = 'PasswordException'
      const abrir = vi.spyOn(adaptadorPdfjs, 'abrir').mockRejectedValueOnce(error)
      const user = userEvent.setup()
      const onReviewChange = vi.fn()
      const { container } = render(
        <FileUpload label="Documento" onFileSelected={() => undefined} onReviewChange={onReviewChange} requireReview />,
      )
      await elegir(user, container, 'protegido.pdf')

      expect(await screen.findByText(/protegido con contraseña/)).toBeInTheDocument()
      expect(casilla()).toBeDisabled()
      expect(casilla()).toHaveAccessibleDescription(/vista previa del documento se muestre correctamente/)
      expect(onReviewChange).not.toHaveBeenCalledWith(expect.any(File))
      abrir.mockRestore()
    })

    it('cerrar y reabrir la vista previa conserva la revisión; quitar el archivo la anula', async () => {
      const user = userEvent.setup()
      const onReviewChange = vi.fn()
      const { container } = render(
        <FileUpload
          label="Documento"
          onFileRemoved={() => undefined}
          onFileSelected={() => undefined}
          onReviewChange={onReviewChange}
          requireReview
        />,
      )
      await elegir(user, container, 'acta.pdf')
      await waitFor(() => expect(casilla()).toBeEnabled())
      await user.click(casilla())

      await user.click(screen.getByRole('button', { name: 'Cerrar vista previa' }))
      expect(screen.queryByRole('region', { name: /Vista previa/ })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Ver vista previa' }))
      expect(await screen.findByText('Página 1 de 1')).toBeInTheDocument()
      expect(casilla()).toBeChecked()

      await user.click(screen.getByRole('button', { name: 'Quitar archivo' }))
      await user.click(screen.getByRole('button', { name: 'Sí, quitar archivo' }))
      const tiras = screen.getByTestId('file-shredder').querySelectorAll('span[class*="strip"]')
      fireEvent.animationEnd(tiras[tiras.length - 1] as HTMLElement)

      // El aviso y la casilla siguen a la vista, sin marcar y bloqueados hasta elegir otro PDF.
      expect(await screen.findByText('Todavía no ha seleccionado un documento')).toBeInTheDocument()
      expect(casilla()).not.toBeChecked()
      expect(casilla()).toBeDisabled()
      expect(casilla()).toHaveAccessibleDescription('Seleccione un documento PDF para habilitar la confirmación.')
      expect(onReviewChange).toHaveBeenLastCalledWith(null)
    })

    it('durante la subida la casilla queda bloqueada y la vista previa se oculta', async () => {
      const user = userEvent.setup()
      const { container, rerender } = render(
        <FileUpload label="Documento" onFileSelected={() => undefined} requireReview />,
      )
      await elegir(user, container, 'acta.pdf')
      await waitFor(() => expect(casilla()).toBeEnabled())
      await user.click(casilla())

      rerender(
        <FileUpload label="Documento" onFileSelected={() => undefined} requireReview uploadState={{ status: 'cargando', percent: 40 }} />,
      )
      expect(casilla()).toBeDisabled()
      expect(casilla()).toBeChecked()
      expect(screen.queryByRole('region', { name: /Vista previa/ })).not.toBeInTheDocument()
    })
  })
})
