import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { PAQUETES_INTERNOS } from '../../herramientas/paquetes-internos.ts'

// "vite build --mode demo" arma una copia aparte que solo habla con el simulador.
export default defineConfig(({ mode }) => ({
  resolve: { alias: PAQUETES_INTERNOS },
  plugins: [react(), tailwindcss()],
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist', chunkSizeWarningLimit: 1500 },
}))
