import { join, resolve } from 'node:path'

// Lleva "@complejo/..." directo a su carpeta. Los enlaces que crea npm en Windows a veces
// usan "c:" y a veces "C:", y Vite terminaría incluyendo React dos veces.
const raiz = resolve(import.meta.dirname, '..').replace(/^[a-z]:/, (unidad) => unidad.toUpperCase())
const paquete = (nombre: string) => join(raiz, 'paquetes', nombre, 'src')

export const PAQUETES_INTERNOS = [
  { find: '@complejo/ui/estilos.css', replacement: join(paquete('ui'), 'estilos.css') },
  ...['datos', 'dominio', 'pantallas', 'ui'].map((nombre) => ({
    find: `@complejo/${nombre}`, replacement: join(paquete(nombre), 'index.ts'),
  })),
]
