import { serveStatic } from '@hono/node-server/serve-static'
import type { Auth } from 'firebase-admin/auth'
import type { Firestore } from 'firebase-admin/firestore'
import { Hono } from 'hono'
import { ZodError } from 'zod'
import { soloAdministrador, soloEstaLaptop } from './acceso.ts'
import { rutasUsuarios } from './usuarios/rutas.ts'
import { ErrorDeUsuario, ServicioUsuarios } from './usuarios/servicio.ts'

// carpetaWeb: la web ya armada, relativa a la carpeta del proyecto.
export function crearApp(auth: Auth, db: Firestore, carpetaWeb?: string) {
  const usuarios = new ServicioUsuarios(auth, db)
  const app = new Hono()

  app.use('*', soloEstaLaptop)
  app.use('/api/*', soloAdministrador(auth, usuarios))
  app.route('/api/usuarios', rutasUsuarios(usuarios))

  if (carpetaWeb) app.use('*', serveStatic({ root: carpetaWeb }))

  app.notFound((c) => c.json({ error: 'No encontrado.' }, 404))
  app.onError((error, c) => {
    if (error instanceof ErrorDeUsuario) return c.json({ error: error.message }, 400)
    if (error instanceof ZodError || error instanceof SyntaxError) {
      return c.json({ error: 'Los datos enviados no son válidos.' }, 400)
    }
    console.error(error)
    return c.json({ error: 'Algo falló en el sistema. Revisa la ventana del servidor.' }, 500)
  })
  return app
}
