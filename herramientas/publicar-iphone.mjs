// Publica la app para iPhone en Firebase Hosting (gratis): npm run publicar-iphone
// Los iPhone que ya la tienen se actualizan solos. No publica la web de administrador.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const clave = join(process.env.LOCALAPPDATA ?? '', 'ComplejoDeportivo', 'clave-firebase.json')
if (!existsSync(clave)) {
  console.error(`Falta la clave de administrador de Firebase. Guárdala en: ${clave}`)
  process.exit(1)
}
const proyecto = JSON.parse(readFileSync(clave, 'utf8')).project_id

function ejecutar(...argumentos) {
  const { status } = spawnSync(process.execPath, argumentos, {
    stdio: 'inherit', env: { ...process.env, GOOGLE_APPLICATION_CREDENTIALS: clave },
  })
  if (status !== 0) {
    console.error('\nNo se publicó. El motivo está más arriba.\n')
    process.exit(status ?? 1)
  }
}

// Carpeta aparte de la del APK: así nunca se publica por error la versión de pruebas.
ejecutar('herramientas/ejecutar.mjs', 'vite', 'build', 'apps/movil', '--outDir', 'dist-iphone', '--emptyOutDir', '--logLevel', 'warn')
ejecutar(join('node_modules', 'firebase-tools', 'lib', 'bin', 'firebase.js'), 'deploy', '--only', 'hosting', '--project', proyecto, '--non-interactive')
console.log(`\nLista para iPhone: https://${proyecto}.web.app`)
