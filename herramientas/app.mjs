// Arma la app Android. Uso:
//   npm run app            -> entrega/ComplejoDeportivo-<version>.apk, con los datos reales
//   npm run app:pruebas    -> app aparte, "Complejo PRUEBAS", que solo habla con el simulador
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const pruebas = process.argv.includes('--pruebas')
const local = process.env.LOCALAPPDATA
if (!local) throw new Error('La app se arma en Windows.')
const JAVA = 'C:\\Program Files\\Android\\Android Studio\\jbr'
const SDK = process.env.ANDROID_HOME ?? join(local, 'Android', 'Sdk')
for (const [nombre, ruta] of [['Android Studio', JAVA], ['el SDK de Android', SDK]]) {
  if (!existsSync(ruta)) terminar(`Falta ${nombre}: ${ruta}`)
}
const entorno = { ...process.env, JAVA_HOME: JAVA, ANDROID_HOME: SDK }
const movil = resolve('apps/movil')

function terminar(mensaje) {
  console.error(`\n${mensaje}\n`)
  process.exit(1)
}
function ejecutar(programa, argumentos, cwd = process.cwd()) {
  const { status } = spawnSync(programa, argumentos, { cwd, env: entorno, stdio: 'inherit' })
  if (status !== 0) terminar('No se pudo armar la app. El motivo está más arriba.')
}

// Android solo acepta una actualización si trae la misma firma. Si se pierde, hay que
// desinstalar la app de todos los celulares: conviene copiar la carpeta privada a un USB.
function asegurarFirma() {
  const carpeta = join(local, 'ComplejoDeportivo')
  const almacen = join(carpeta, 'firma-app.keystore')
  const datos = join(carpeta, 'firma-app.properties')
  if (existsSync(almacen) !== existsSync(datos)) terminar(`La firma está incompleta en ${carpeta}. Recupérala de tu copia.`)
  if (existsSync(almacen)) return
  mkdirSync(carpeta, { recursive: true })
  const clave = randomBytes(24).toString('hex')
  ejecutar(join(JAVA, 'bin', 'keytool.exe'), [
    '-genkeypair', '-keystore', almacen, '-alias', 'complejo', '-storepass', clave, '-keypass', clave,
    '-keyalg', 'RSA', '-keysize', '3072', '-validity', '18250', '-dname', 'CN=Complejo Deportivo',
  ])
  writeFileSync(datos, `clave=${clave}\n`)
  console.log(`Firma creada en ${carpeta}. Guarda una copia en un USB.`)
}

if (!pruebas) asegurarFirma()
ejecutar(process.execPath, ['herramientas/ejecutar.mjs', 'vite', 'build', 'apps/movil', '--logLevel', 'warn', ...(pruebas ? ['--mode', 'demo'] : [])])
ejecutar(process.execPath, [resolve('node_modules/@capacitor/cli/bin/capacitor'), 'sync', 'android'], movil)
const android = join(movil, 'android')
const tipo = pruebas ? 'debug' : 'release'
ejecutar(join(JAVA, 'bin', 'java.exe'), ['-jar', 'gradle/wrapper/gradle-wrapper.jar', '--console=plain', '-q', pruebas ? 'assembleDebug' : 'assembleRelease'], android)

const { version } = JSON.parse(readFileSync(join(movil, 'package.json'), 'utf8'))
mkdirSync('entrega', { recursive: true })
const apk = join('entrega', `ComplejoDeportivo-${pruebas ? 'PRUEBAS' : version}.apk`)
copyFileSync(join(local, 'ComplejoDeportivo-compilado', 'app', 'outputs', 'apk', tipo, `app-${tipo}.apk`), apk)
console.log(`\nApp lista: ${resolve(apk)}`)
