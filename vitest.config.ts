import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { include: ['paquetes/*/pruebas/**/*.prueba.ts', 'apps/*/pruebas/**/*.prueba.ts'] },
})
