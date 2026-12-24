// Crea un administrador: npm run crear-admin -- <usuario> "<nombre>"
import { randomBytes } from 'node:crypto'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { iniciarAdmin } from './configuracion.ts'
import { ErrorDeUsuario, ServicioUsuarios } from './usuarios/servicio.ts'

const [usuario, nombre] = process.argv.slice(2)
if (!usuario || !nombre) {
  console.error('Uso: npm run crear-admin -- <usuario> "<nombre>"')
  process.exit(1)
}
try {
  const admin = iniciarAdmin()
  const clave = randomBytes(9).toString('base64url')
  await new ServicioUsuarios(getAuth(admin), getFirestore(admin)).crear({ usuario, nombre, clave, rol: 'admin' })
  console.log(`Administrador creado.\n  Usuario: ${usuario}\n  Contraseña temporal: ${clave}\nCámbiala al entrar.`)
} catch (error) {
  console.error(error instanceof ErrorDeUsuario ? error.message : error)
  process.exit(1)
}
