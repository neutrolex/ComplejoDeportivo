// VS Code abre la terminal en "c:\..." y Vitest falla si la unidad va en minúscula.
// Este lanzador la pone en mayúscula y ejecuta Vitest con los mismos argumentos.
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

const carpeta = process.cwd().replace(/^[a-z]:/, (unidad) => unidad.toUpperCase())
const vitest = join(carpeta, 'node_modules', 'vitest', 'vitest.mjs')
const { status } = spawnSync(process.execPath, [vitest, ...process.argv.slice(2)], {
  cwd: carpeta,
  stdio: 'inherit',
})
process.exit(status ?? 1)
