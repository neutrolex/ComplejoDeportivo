import { spawn } from 'node:child_process'
import { serve } from '@hono/node-server'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { crearApp } from './app.ts'
import { CARPETA_RESPALDOS, iniciarAdmin, PUERTO, usaSimulador } from './configuracion.ts'
import { crearRespaldo } from './respaldos/respaldo.ts'

const DIRECCION = `http://localhost:${PUERTO}`

function abrirNavegador() {
  if (process.env.SIN_NAVEGADOR || process.platform !== 'win32') return
  spawn('cmd', ['/c', 'start', '', DIRECCION], { detached: true, stdio: 'ignore' })
}

function terminarCon(mensaje: string): never {
  console.error(`\n${mensaje}\n`)
  process.exit(1)
}

function conectarAdmin() {
  try {
    return iniciarAdmin()
  } catch (error) {
    return terminarCon((error as Error).message)
  }
}

const admin = conectarAdmin()
const db = getFirestore(admin)
const carpetaWeb = usaSimulador() ? 'apps/web/dist-demo' : 'apps/web/dist'

// 127.0.0.1: ningún otro equipo de la red puede conectarse.
const servidor = serve({ fetch: crearApp(getAuth(admin), db, carpetaWeb).fetch, hostname: '127.0.0.1', port: PUERTO }, () => {
  console.log(`Sistema abierto en ${DIRECCION}${usaSimulador() ? ' (simulador)' : ''}`)
  console.log('Para cerrarlo, cierra esta ventana.')
  abrirNavegador()
})
servidor.on('error', (error: NodeJS.ErrnoException) => {
  terminarCon(error.code === 'EADDRINUSE' ? `El sistema ya está abierto. Entra a ${DIRECCION}` : error.message)
})

if (!usaSimulador()) {
  crearRespaldo(db, CARPETA_RESPALDOS)
    .then((ruta) => console.log(`Respaldo guardado en ${ruta}`))
    .catch((error: unknown) => console.error('ATENCIÓN: no se pudo crear el respaldo.', error))
}
