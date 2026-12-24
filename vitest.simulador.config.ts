import { defineConfig } from 'vitest/config'

// Pruebas que necesitan el simulador de Firebase. Cada archivo usa su propio proyecto
// "demo-...", así corren a la vez sin mezclarse. "demo-" nunca se conecta a Google.
export default defineConfig({
  test: { include: ['**/pruebas/**/*.simulador.ts'], exclude: ['**/node_modules/**'], testTimeout: 20_000 },
})
