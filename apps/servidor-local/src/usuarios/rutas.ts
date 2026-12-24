import { Hono } from 'hono'
import { z } from 'zod'
import type { VariablesSesion } from '../acceso.ts'
import type { ServicioUsuarios } from './servicio.ts'

const rol = z.enum(['admin', 'usuario'])
const esquemaNuevo = z.strictObject({ nombre: z.string(), usuario: z.string(), clave: z.string().max(200), rol })
const esquemaCambios = z.strictObject({
  nombre: z.string().optional(), rol: rol.optional(), activo: z.boolean().optional(),
})
const esquemaClave = z.strictObject({ clave: z.string().max(200) })

export function rutasUsuarios(servicio: ServicioUsuarios) {
  return new Hono<VariablesSesion>()
    .get('/', async (c) => c.json(await servicio.listar()))
    .post('/', async (c) => {
      const uid = await servicio.crear(esquemaNuevo.parse(await c.req.json()))
      return c.json({ uid }, 201)
    })
    .patch('/:uid', async (c) => {
      await servicio.editar(c.req.param('uid'), esquemaCambios.parse(await c.req.json()), c.get('uid'))
      return c.body(null, 204)
    })
    .put('/:uid/clave', async (c) => {
      await servicio.cambiarClave(c.req.param('uid'), esquemaClave.parse(await c.req.json()).clave)
      return c.body(null, 204)
    })
}
