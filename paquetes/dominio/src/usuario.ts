export type Rol = 'admin' | 'usuario'

export interface FichaUsuario {
  nombre: string
  usuario: string
  rol: Rol
  activo: boolean
}

export const LARGO_MINIMO_CLAVE = 8

export function normalizarUsuario(texto: string): string {
  return texto.trim().toLowerCase()
}

export function esUsuarioValido(usuario: string): boolean {
  return /^[a-z0-9][a-z0-9._-]{2,29}$/.test(usuario)
}

// Firebase exige un correo para iniciar sesión, pero aquí cada persona entra con su
// nombre de usuario. ".invalid" está reservado: nunca será el correo real de alguien.
export function correoInterno(usuario: string): string {
  return `${normalizarUsuario(usuario)}@complejo.invalid`
}
