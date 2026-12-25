import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { sinInternet } from './sin-internet.ts'
import { PAQUETES_INTERNOS } from '../../herramientas/paquetes-internos.ts'

// "--mode demo" arma la app para probarla con el simulador de Firebase, sin tocar datos reales.
export default defineConfig({
  resolve: { alias: PAQUETES_INTERNOS },
  plugins: [react(), tailwindcss(), sinInternet()],
  build: { chunkSizeWarningLimit: 1500 },
})
