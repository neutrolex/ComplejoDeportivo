import { correoInterno, type FichaUsuario } from '@complejo/dominio'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { clearIndexedDbPersistence, doc, onSnapshot, terminate } from 'firebase/firestore'
import type { Conexion } from './conexion.ts'

export interface Sesion extends FichaUsuario {
  uid: string
}

export async function entrar({ auth }: Conexion, usuario: string, clave: string): Promise<void> {
  await signInWithEmailAndPassword(auth, correoInterno(usuario), clave)
}

export async function salir({ auth }: Conexion): Promise<void> {
  await signOut(auth)
}

// Quita del equipo los cierres y deudas descargados. Después hay que volver a cargar la página.
// Los registros sin enviar no se tocan: esperan a que su autor vuelva a entrar.
export async function borrarCopiaLocal({ db }: Conexion): Promise<void> {
  await terminate(db)
  await clearIndexedDbPersistence(db)
}

export type EstadoSesion =
  | { tipo: 'sin-entrar' }
  | { tipo: 'desactivada' }
  | { tipo: 'activa'; sesion: Sesion }

export function observarSesion(
  { auth, db }: Conexion, avisar: (estado: EstadoSesion) => void, alFallar: (error: Error) => void,
): () => void {
  let dejarFicha = () => {}
  const dejarAuth = onAuthStateChanged(auth, (cuenta) => {
    dejarFicha()
    dejarFicha = () => {}
    if (!cuenta) return avisar({ tipo: 'sin-entrar' })
    dejarFicha = onSnapshot(doc(db, 'usuarios', cuenta.uid), (documento) => {
      // Sin internet y sin copia local todavía no se sabe nada: no se cierra la sesión.
      if (!documento.exists() && documento.metadata.fromCache) return
      const ficha = documento.data() as FichaUsuario | undefined
      avisar(ficha?.activo ? { tipo: 'activa', sesion: { uid: cuenta.uid, ...ficha } } : { tipo: 'desactivada' })
    }, alFallar)
  }, alFallar)
  return () => {
    dejarFicha()
    dejarAuth()
  }
}
