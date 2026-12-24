// Recupera un respaldo en una base vacía: npm run restaurar -- "<archivo.json>"
import { getFirestore } from 'firebase-admin/firestore'
import { iniciarAdmin } from './configuracion.ts'
import { restaurarRespaldo } from './respaldos/respaldo.ts'

const ruta = process.argv[2]
if (!ruta) {
  console.error('Uso: npm run restaurar -- "<archivo.json>"')
  process.exit(1)
}
const cantidad = await restaurarRespaldo(getFirestore(iniciarAdmin()), ruta)
console.log(`Listo: ${cantidad} registros recuperados. Las cuentas de usuario se crean de nuevo desde la web.`)
