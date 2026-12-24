import type { FirebaseOptions } from 'firebase/app'

// Datos del proyecto en Firebase. No son secretos: la seguridad está en firestore.rules.
// Pendiente: copiarlos desde la consola de Firebase al conectar el proyecto real.
export const PROYECTO: FirebaseOptions | null = null

export const PROYECTO_DEMO: FirebaseOptions = { projectId: 'demo-complejo', apiKey: 'demo' }
