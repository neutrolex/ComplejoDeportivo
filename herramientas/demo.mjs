// Se ejecuta dentro del simulador: crea datos de ejemplo y abre el sistema.
import { spawnSync } from 'node:child_process'

for (const archivo of ['demo.ts', 'main.ts']) {
  const { status } = spawnSync(process.execPath, [`apps/servidor-local/src/${archivo}`], { stdio: 'inherit' })
  if (status !== 0) process.exit(status ?? 1)
}
