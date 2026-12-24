// VS Code abre la terminal en "c:\..." y Vite y Vitest fallan si la unidad va en
// minúscula. Este lanzador la pone en mayúscula y ejecuta la herramienta indicada:
//   node herramientas/ejecutar.mjs vite build ...
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

const PROGRAMAS = { vite: ['vite', 'bin', 'vite.js'], vitest: ['vitest', 'vitest.mjs'] }
const [nombre, ...argumentos] = process.argv.slice(2)
const programa = PROGRAMAS[nombre]
if (!programa) throw new Error(`Herramienta desconocida: ${nombre}`)

const carpeta = process.cwd().replace(/^[a-z]:/, (unidad) => unidad.toUpperCase())
const { status } = spawnSync(process.execPath, [join(carpeta, 'node_modules', ...programa), ...argumentos], {
  cwd: carpeta,
  stdio: 'inherit',
})
process.exit(status ?? 1)
