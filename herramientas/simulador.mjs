// Abre el simulador de Firebase en esta laptop (nunca se conecta a Google) y
// ejecuta dentro el comando indicado. Necesita Java 25: usa el que trae Android Studio.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { delimiter, join } from 'node:path'

const javaDeAndroidStudio = 'C:\\Program Files\\Android\\Android Studio\\jbr'
const entorno = { ...process.env }
if (existsSync(javaDeAndroidStudio)) {
  // En Windows la variable puede llamarse "Path" o "PATH".
  const ruta = Object.keys(entorno).find((nombre) => nombre.toUpperCase() === 'PATH') ?? 'PATH'
  entorno[ruta] = join(javaDeAndroidStudio, 'bin') + delimiter + (entorno[ruta] ?? '')
  entorno.JAVA_HOME = javaDeAndroidStudio
}

const firebase = join('node_modules', 'firebase-tools', 'lib', 'bin', 'firebase.js')
const { status } = spawnSync(
  process.execPath,
  [firebase, 'emulators:exec', '--only', 'auth,firestore', '--project', 'demo-complejo', process.argv.slice(2).join(' ')],
  { stdio: 'inherit', env: entorno },
)
process.exit(status ?? 1)
