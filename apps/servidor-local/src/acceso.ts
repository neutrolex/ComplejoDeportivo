import type { Auth } from 'firebase-admin/auth'
import { createMiddleware } from 'hono/factory'
import type { ServicioUsuarios } from './usuarios/servicio.ts'

export type VariablesSesion = { Variables: { uid: string } }

const NOMBRES_LOCALES = new Set(['localhost', '127.0.0.1'])

// El servidor ya escucha solo en esta laptop. Esto evita además que una página web
// maliciosa, abierta en el navegador, se haga pasar por el sistema.
export const soloEstaLaptop = createMiddleware(async (c, siguiente) => {
  const nombre = (c.req.header('host') ?? '').replace(/:\d+$/, '')
  if (!NOMBRES_LOCALES.has(nombre)) return c.json({ error: 'Solo disponible en esta laptop.' }, 403)
  await siguiente()
})

export function soloAdministrador(auth: Auth, usuarios: ServicioUsuarios) {
  return createMiddleware<VariablesSesion>(async (c, siguiente) => {
    const token = /^Bearer (.+)$/.exec(c.req.header('authorization') ?? '')?.[1]
    if (!token) return c.json({ error: 'Inicia sesión.' }, 401)
    let uid: string
    try {
      uid = (await auth.verifyIdToken(token, true)).uid
    } catch {
      return c.json({ error: 'La sesión no es válida. Vuelve a entrar.' }, 401)
    }
    const ficha = await usuarios.buscar(uid)
    if (!ficha?.activo || ficha.rol !== 'admin') {
      return c.json({ error: 'Solo el administrador puede hacer esto.' }, 403)
    }
    c.set('uid', uid)
    await siguiente()
  })
}
