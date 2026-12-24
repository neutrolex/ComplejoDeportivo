import { initializeApp, type FirebaseOptions } from 'firebase/app'
import {
  browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, type Auth,
} from 'firebase/auth'
import {
  connectFirestoreEmulator, disableNetwork, enableNetwork, initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  persistentSingleTabManager,
  type Firestore,
} from 'firebase/firestore'

export interface Conexion {
  auth: Auth
  db: Firestore
}

interface Opciones {
  usarSimulador?: boolean
  // En la app nunca hay dos pestañas. Sin esto, al reabrirla esperaría varios segundos por la "otra".
  unaSolaVentana?: boolean
}

// La copia local de Firestore permite ver los últimos datos sin internet.
export function conectar(configuracion: FirebaseOptions, { usarSimulador = false, unaSolaVentana = false }: Opciones = {}): Conexion {
  const app = initializeApp(configuracion)
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: unaSolaVentana ? persistentSingleTabManager({ forceOwnership: true }) : persistentMultipleTabManager(),
    }),
  })
  if (usarSimulador) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  return { auth, db }
}

// Obliga a Firestore a reconectarse y traer lo último.
export async function refrescar({ db }: Conexion): Promise<void> {
  await disableNetwork(db)
  await enableNetwork(db)
}

export function mensajeDeError(error: unknown): string {
  const codigo = (error as { code?: string } | null)?.code ?? ''
  if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email'].includes(codigo)) {
    return 'El usuario o la contraseña no coinciden.'
  }
  if (codigo === 'auth/user-disabled') return 'Esta cuenta está desactivada. Habla con el administrador.'
  if (codigo === 'auth/too-many-requests') return 'Demasiados intentos. Espera unos minutos y vuelve a probar.'
  if (codigo === 'auth/network-request-failed' || codigo === 'unavailable') return 'No hay conexión a internet.'
  if (codigo === 'permission-denied') return 'No tienes permiso para hacer esto.'
  return error instanceof Error && !codigo ? error.message : 'Algo falló. Vuelve a intentarlo.'
}
