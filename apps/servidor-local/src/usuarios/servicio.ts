import {
  correoInterno, esUsuarioValido, LARGO_MINIMO_CLAVE, normalizarUsuario, type FichaUsuario, type Rol,
} from '@complejo/dominio'
import type { Auth } from 'firebase-admin/auth'
import type { Firestore } from 'firebase-admin/firestore'

// Error que se le puede mostrar a la persona tal cual.
export class ErrorDeUsuario extends Error {}

export interface UsuarioListado extends FichaUsuario { uid: string }
export interface DatosNuevos { nombre: string; usuario: string; clave: string; rol: Rol }
export type Cambios = Partial<Pick<FichaUsuario, 'nombre' | 'rol' | 'activo'>>

export class ServicioUsuarios {
  private readonly auth: Auth
  private readonly db: Firestore

  constructor(auth: Auth, db: Firestore) {
    this.auth = auth
    this.db = db
  }

  private get fichas() {
    return this.db.collection('usuarios')
  }

  async listar(): Promise<UsuarioListado[]> {
    const resultado = await this.fichas.orderBy('nombre').get()
    return resultado.docs.map((ficha) => ({ uid: ficha.id, ...(ficha.data() as FichaUsuario) }))
  }

  async buscar(uid: string): Promise<FichaUsuario | null> {
    return ((await this.fichas.doc(uid).get()).data() as FichaUsuario | undefined) ?? null
  }

  async crear(datos: DatosNuevos): Promise<string> {
    const usuario = normalizarUsuario(datos.usuario)
    if (!esUsuarioValido(usuario)) {
      throw new ErrorDeUsuario('El usuario debe tener de 3 a 30 letras, números, puntos o guiones, sin espacios ni tildes.')
    }
    const ficha: FichaUsuario = { nombre: validarNombre(datos.nombre), usuario, rol: datos.rol, activo: true }
    validarClave(datos.clave)

    let uid: string
    try {
      uid = (await this.auth.createUser({ email: correoInterno(usuario), password: datos.clave })).uid
    } catch (error) {
      if ((error as { code?: string }).code === 'auth/email-already-exists') {
        throw new ErrorDeUsuario('Ya existe una persona con ese nombre de usuario.')
      }
      throw error
    }
    try {
      await this.fichas.doc(uid).create(ficha)
    } catch (error) {
      await this.auth.deleteUser(uid) // sin ficha la cuenta no serviría
      throw error
    }
    return uid
  }

  async editar(uid: string, cambios: Cambios, quienEdita: string): Promise<void> {
    if (uid === quienEdita && (cambios.activo === false || cambios.rol === 'usuario')) {
      throw new ErrorDeUsuario('No puedes desactivarte ni quitarte el rol de administrador.')
    }
    const limpios = cambios.nombre === undefined ? cambios : { ...cambios, nombre: validarNombre(cambios.nombre) }
    if (!(await this.buscar(uid))) throw new ErrorDeUsuario('Esa persona no existe.')

    // Primero la ficha: las reglas de Firebase cortan el acceso en ese instante.
    await this.fichas.doc(uid).update({ ...limpios })
    if (cambios.activo !== undefined) {
      await this.auth.updateUser(uid, { disabled: !cambios.activo })
      if (!cambios.activo) await this.auth.revokeRefreshTokens(uid)
    }
  }

  async cambiarClave(uid: string, clave: string): Promise<void> {
    validarClave(clave)
    if (!(await this.buscar(uid))) throw new ErrorDeUsuario('Esa persona no existe.')
    await this.auth.updateUser(uid, { password: clave })
    await this.auth.revokeRefreshTokens(uid) // cierra las sesiones abiertas con la clave anterior
  }
}

function validarNombre(nombre: string): string {
  const limpio = nombre.trim()
  if (limpio.length < 1 || limpio.length > 60) throw new ErrorDeUsuario('Escribe un nombre de hasta 60 letras.')
  return limpio
}

function validarClave(clave: string): void {
  if (clave.length < LARGO_MINIMO_CLAVE) {
    throw new ErrorDeUsuario(`La contraseña debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres.`)
  }
}
