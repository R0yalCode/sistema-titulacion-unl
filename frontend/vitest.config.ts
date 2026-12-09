import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    // Mismo origen que la API simulada: el XMLHttpRequest de jsdom aplica CORS
    // (a diferencia de fetch en Node), y en el despliegue real nginx sirve el
    // frontend y la API desde el mismo origen. Necesario para las subidas con
    // progreso (`uploadWithProgress`).
    environmentOptions: { jsdom: { url: 'http://localhost:8000/' } },
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    env: {
      VITE_API_BASE_URL: 'http://localhost:8000',
      VITE_APP_NAME: 'SGT-SIAAF',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      exclude: ['src/mocks/**', 'src/test/**', '**/*.config.*', 'dist/**'],
    },
  },
})
