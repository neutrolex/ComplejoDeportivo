import type { Conexion } from '@complejo/datos'

// Pide algo al servidor de esta laptop, con la sesión del administrador.
export async function pedir<T>({ auth }: Conexion, metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  const token = await auth.currentUser?.getIdToken()
  let respuesta: Response
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })
  } catch {
    throw new Error('El sistema de esta laptop no responde. Vuelve a abrir iniciar.bat.')
  }
  const datos = respuesta.status === 204 ? undefined : await respuesta.json()
  if (!respuesta.ok) throw new Error((datos as { error?: string }).error ?? 'Algo falló. Vuelve a intentarlo.')
  return datos as T
}
