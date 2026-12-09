import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { FileTypeIcon, fileTypeLabel } from './FileTypeIcon'
import { FileUploadProgress, formatFileSize } from './FileUploadProgress'

function iconoDe(container: HTMLElement): SVGElement {
  return container.querySelector('svg[data-fill]') as SVGElement
}

describe('FileTypeIcon', () => {
  it('deriva la etiqueta del tipo de archivo de la extensión', () => {
    expect(fileTypeLabel('acta-final.pdf')).toBe('PDF')
    expect(fileTypeLabel('informe.DOCX')).toBe('DOCX')
    expect(fileTypeLabel('sin-extension')).toBe('ARCH')
  })

  it('se llena según el porcentaje y es decorativo para lectores de pantalla', () => {
    const { container } = render(<FileTypeIcon fileName="acta.pdf" fill={40} />)
    const svg = iconoDe(container)
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('data-fill', '40')
    expect(container.querySelector('rect')).toHaveStyle({ transform: 'translateY(60%)' })
  })

  it('con progreso desconocido usa un relleno indeterminado, no un porcentaje', () => {
    const { container } = render(<FileTypeIcon fileName="acta.pdf" fill={null} />)
    expect(iconoDe(container)).toHaveAttribute('data-fill', 'indeterminado')
  })

  it('usa ids de recorte únicos cuando hay varios iconos', () => {
    const { container } = render(
      <>
        <FileTypeIcon fileName="a.pdf" fill={10} />
        <FileTypeIcon fileName="b.pdf" fill={20} />
      </>,
    )
    const ids = Array.from(container.querySelectorAll('clipPath')).map((clip) => clip.id)
    expect(new Set(ids).size).toBe(2)
  })
})

describe('FileUploadProgress', () => {
  it('formatea el tamaño en KB o MB', () => {
    expect(formatFileSize(300)).toBe('1 KB')
    expect(formatFileSize(150 * 1024)).toBe('150 KB')
    expect(formatFileSize(3.5 * 1024 * 1024)).toBe('3.50 MB')
  })

  it('pendiente: muestra nombre, tamaño y estado sin barra de progreso', () => {
    render(<FileUploadProgress fileName="acta.pdf" fileSize={2048} status="pendiente" />)
    expect(screen.getByRole('group', { name: 'Archivo acta.pdf' })).toBeInTheDocument()
    expect(screen.getByText('acta.pdf')).toBeInTheDocument()
    expect(screen.getByText('2 KB')).toBeInTheDocument()
    expect(screen.getByText('Listo para subir')).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('cargando: expone el porcentaje real en la barra accesible y en el icono', () => {
    const { container } = render(
      <FileUploadProgress fileName="acta.pdf" percent={42} status="cargando" />,
    )
    const barra = screen.getByRole('progressbar', { name: 'Progreso de subida de acta.pdf' })
    expect(barra).toHaveAttribute('aria-valuenow', '42')
    expect(screen.getByText('42%')).toBeInTheDocument()
    expect(screen.getByText('Subiendo…')).toBeInTheDocument()
    expect(iconoDe(container)).toHaveAttribute('data-fill', '42')
  })

  it('cargando sin total conocido: no muestra porcentaje inventado', () => {
    render(<FileUploadProgress fileName="acta.pdf" percent={null} status="cargando" />)
    const barra = screen.getByRole('progressbar')
    expect(barra).not.toHaveAttribute('aria-valuenow')
    expect(barra).toHaveAttribute('aria-valuetext', 'Subiendo, progreso desconocido')
    expect(screen.queryByText(/%$/)).not.toBeInTheDocument()
  })

  it('100 % enviado sin respuesta del servidor es "procesando", no "completado"', () => {
    const { container } = render(
      <FileUploadProgress fileName="acta.pdf" percent={100} status="cargando" />,
    )
    expect(screen.getByText('Procesando en el servidor…')).toBeInTheDocument()
    expect(screen.queryByText('Subido correctamente')).not.toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuetext',
      'Enviado; procesando en el servidor',
    )
    // Sin marca de confirmación hasta que el consumidor recibe la respuesta real.
    expect(container.querySelectorAll('svg')).toHaveLength(1)
  })

  it('completado: icono lleno, confirmación y sin barra', () => {
    const { container } = render(<FileUploadProgress fileName="acta.pdf" status="completado" />)
    expect(screen.getByText('Subido correctamente')).toBeInTheDocument()
    expect(iconoDe(container)).toHaveAttribute('data-fill', '100')
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(container.querySelectorAll('svg')).toHaveLength(2)
  })

  it('error: muestra el mensaje real y permite reintentar', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(
      <FileUploadProgress
        errorMessage="El archivo supera 10 MB."
        fileName="acta.pdf"
        onRetry={onRetry}
        percent={30}
        status="error"
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('El archivo supera 10 MB.')
    expect(screen.getByText('No se pudo subir')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('error sin onRetry no ofrece reintentar', () => {
    render(<FileUploadProgress errorMessage="Sin permiso." fileName="acta.pdf" status="error" />)
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
  })

  it('renderiza las acciones adicionales', () => {
    render(
      <FileUploadProgress
        actions={<button type="button">Quitar</button>}
        fileName="a.pdf"
        status="pendiente"
      />,
    )
    expect(screen.getByRole('button', { name: 'Quitar' })).toBeInTheDocument()
  })

  it('no tiene violaciones de accesibilidad en ninguno de los estados', async () => {
    const { container } = render(
      <>
        <FileUploadProgress fileName="a.pdf" status="pendiente" />
        <FileUploadProgress fileName="b.pdf" percent={60} status="cargando" />
        <FileUploadProgress fileName="c.pdf" status="completado" />
        <FileUploadProgress
          errorMessage="Falló."
          fileName="d.pdf"
          onRetry={() => undefined}
          status="error"
        />
      </>,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})
