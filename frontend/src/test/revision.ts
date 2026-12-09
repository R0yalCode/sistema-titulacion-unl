import { waitFor, within } from '@testing-library/react'
import type userEvent from '@testing-library/user-event'
import { expect } from 'vitest'
import { TEXTO_CONFIRMACION_REVISION } from '@/components/ui/ConfirmacionRevision'

/**
 * Paso obligatorio antes de enviar un documento: espera a que la vista previa
 * (PDF simulado en la suite) habilite la casilla y la marca.
 */
export async function confirmarRevision(
  user: ReturnType<typeof userEvent.setup>,
  ambito: HTMLElement = document.body,
) {
  const casilla = within(ambito).getByRole('checkbox', { name: TEXTO_CONFIRMACION_REVISION })
  await waitFor(() => expect(casilla).toBeEnabled())
  await user.click(casilla)
}
