import { initializeApp, type FirebaseOptions } from 'firebase/app'
import {
  browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, type Auth,
} from 'firebase/auth'
import {
  connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'

export interface Conexion {
  auth: Auth
  db: Firestore
}

// La copia local de Firestore permite ver los últimos datos sin internet.
export function conectar(configuracion: FirebaseOptions, usarSimulador = false): Conexion {
  const app = initializeApp(configuracion)
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
  if (usarSimulador) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  return { auth, db }
}
