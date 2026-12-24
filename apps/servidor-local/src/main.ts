import { serve } from '@hono/node-server'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { crearApp } from './app.ts'
import { CARPETA_RESPALDOS, iniciarAdmin, PUERTO, usaSimulador } from './configuracion.ts'
import { crearRespaldo } from './respaldos/respaldo.ts'

const admin = iniciarAdmin()
const db = getFirestore(admin)

// 127.0.0.1: ningún otro equipo de la red puede conectarse.
serve({ fetch: crearApp(getAuth(admin), db).fetch, hostname: '127.0.0.1', port: PUERTO }, () => {
  console.log(`Sistema abierto en http://localhost:${PUERTO}${usaSimulador() ? ' (simulador)' : ''}`)
})

if (!usaSimulador()) {
  crearRespaldo(db, CARPETA_RESPALDOS)
    .then((ruta) => console.log(`Respaldo guardado en ${ruta}`))
    .catch((error: unknown) => console.error('ATENCIÓN: no se pudo crear el respaldo.', error))
}
