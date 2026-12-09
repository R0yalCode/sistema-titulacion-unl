import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmacionRevision, TEXTO_CONFIRMACION_REVISION } from './ConfirmacionRevision'

describe('ConfirmacionRevision', () => {
  it('muestra el aviso institucional completo', () => {
    render(<ConfirmacionRevision checked={false} onChange={() => undefined} />)
    expect(screen.getByRole('alert')).toHaveTextContent(
      'IMPORTANTE: Antes de enviar, revise cuidadosamente el documento seleccionado y compruebe que corresponde al trámite que está realizando. Una vez enviado, el documento no podrá retirarse ni sustituirse mediante esta operación.',
    )
    expect(screen.getByText('IMPORTANTE:').tagName).toBe('STRONG')
  })

  it('la casilla no está marcada por defecto y comunica el cambio', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<ConfirmacionRevision checked={false} onChange={onChange} />)
    const casilla = screen.getByRole('checkbox', { name: TEXTO_CONFIRMACION_REVISION })
    expect(casilla).not.toBeChecked()
    await user.click(casilla)
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('deshabilitada, explica el motivo y no se puede marcar', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <ConfirmacionRevision
        checked={false}
        disabled
        motivoDeshabilitado="Disponible cuando la vista previa se muestre correctamente."
        onChange={onChange}
      />,
    )
    const casilla = screen.getByRole('checkbox', { name: TEXTO_CONFIRMACION_REVISION })
    expect(casilla).toBeDisabled()
    expect(casilla).toHaveAccessibleDescription(
      'Disponible cuando la vista previa se muestre correctamente.',
    )
    await user.click(casilla)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('no tiene violaciones de accesibilidad', async () => {
    const { container } = render(<ConfirmacionRevision checked onChange={() => undefined} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
