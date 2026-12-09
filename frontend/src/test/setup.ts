import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, beforeAll, expect, vi } from 'vitest'
import * as vitestAxeMatchersModule from 'vitest-axe/matchers'
import { server } from './server'

type AxeMatcherResult = { pass: boolean; message: () => string }

// vitest-axe@0.1.0 ships una `extend-expect.js` vacía y tipa este export como
// type-only por error de empaquetado; se recupera el valor en tiempo de
// ejecución y se registra manualmente contra el `expect` de Vitest.
const { toHaveNoViolations } = vitestAxeMatchersModule as unknown as {
  toHaveNoViolations: (results: unknown) => AxeMatcherResult
}

expect.extend({ toHaveNoViolations })

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

// pdf.js no puede dibujar en jsdom (sin canvas): en la suite, la vista previa
// usa un PDF simulado de una página. Las pruebas del motor inyectan su propio
// adaptador (incluido el pdf.js real en Node, motorPdf.pdfjs.test.ts).
vi.mock('@/lib/pdf/adaptadorPdfjs', () => ({
  adaptadorPdfjs: {
    abrir: async () => ({
      numPaginas: 1,
      tamanioPagina: async () => ({ ancho: 595, alto: 842 }),
      renderizarPagina: async () => undefined,
      destruir: async () => undefined,
    }),
  },
}))
