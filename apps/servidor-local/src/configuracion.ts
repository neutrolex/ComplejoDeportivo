import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { cert, initializeApp, type App } from 'firebase-admin/app'

// Fuera del proyecto a propósito: ni OneDrive ni Git deben tener la clave o los respaldos.
export const CARPETA_PRIVADA = join(
  process.env.LOCALAPPDATA ?? join(homedir(), '.local', 'share'), 'ComplejoDeportivo',
)
export const RUTA_CLAVE = join(CARPETA_PRIVADA, 'clave-firebase.json')
export const CARPETA_RESPALDOS = process.env.COMPLEJO_RESPALDOS ?? join(CARPETA_PRIVADA, 'respaldos')
export const PUERTO = 3000

export function usaSimulador(): boolean {
  return Boolean(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST)
}

export function iniciarAdmin(): App {
  if (usaSimulador()) return initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? 'demo-complejo' })
  if (!existsSync(RUTA_CLAVE)) {
    throw new Error(`Falta la clave de administrador de Firebase. Guárdala en: ${RUTA_CLAVE}`)
  }
  return initializeApp({ credential: cert(JSON.parse(readFileSync(RUTA_CLAVE, 'utf8'))) })
}
