import { correoInterno, type FichaUsuario } from '@complejo/dominio'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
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

// Avisa con la sesión, o con null si nadie ha entrado o si la ficha fue desactivada.
export function observarSesion(
  { auth, db }: Conexion, avisar: (sesion: Sesion | null) => void, alFallar: (error: Error) => void,
): () => void {
  let dejarFicha = () => {}
  const dejarAuth = onAuthStateChanged(auth, (cuenta) => {
    dejarFicha()
    dejarFicha = () => {}
    if (!cuenta) return avisar(null)
    dejarFicha = onSnapshot(doc(db, 'usuarios', cuenta.uid), (documento) => {
      // Sin internet y sin copia local todavía no se sabe nada: no se cierra la sesión.
      if (!documento.exists() && documento.metadata.fromCache) return
      const ficha = documento.data() as FichaUsuario | undefined
      avisar(ficha?.activo ? { uid: cuenta.uid, ...ficha } : null)
    }, alFallar)
  }, alFallar)
  return () => {
    dejarFicha()
    dejarAuth()
  }
}
