// Llena el simulador con datos inventados para probar el sistema sin tocar nada real.
import { CAMPOS, claveCierre, jornadaDe, sumarDias } from '@complejo/dominio'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { iniciarAdmin, usaSimulador } from './configuracion.ts'
import { ServicioUsuarios } from './usuarios/servicio.ts'

if (!usaSimulador()) throw new Error('La demostración solo funciona en el simulador.')

const admin = iniciarAdmin()
const db = getFirestore(admin)
const usuarios = new ServicioUsuarios(getAuth(admin), db)
const clave = 'demo1234'
await usuarios.crear({ nombre: 'Administrador', usuario: 'admin', clave, rol: 'admin' })
const uidRosa = await usuarios.crear({ nombre: 'Rosa', usuario: 'rosa', clave, rol: 'usuario' })
await usuarios.crear({ nombre: 'Miguel', usuario: 'miguel', clave, rol: 'usuario' })

// Números que parecen al azar, pero salen iguales cada vez.
let semilla = 7
const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 }

const hoy = jornadaDe(new Date())
const escritor = db.bulkWriter()
const guardar = (coleccion: string, id: string, operacionId: string, version: number, tipo: string, nuevo: object, extra: object, cuando: Date) => {
  const firma = { autorUid: uidRosa, autorNombre: 'Rosa', actualizadoEn: Timestamp.fromDate(cuando) }
  void escritor.set(db.collection(coleccion).doc(id), { ...extra, ...nuevo, version, operacionId, ...firma })
  void escritor.set(db.collection('historial').doc(operacionId), { tipo, documento: id, version, anterior: null, nuevo, ...firma })
}
for (let atras = 215; atras >= 1; atras--) {
  const fecha = sumarDias(hoy, -atras)
  const finDeSemana = [0, 5, 6].includes(new Date(`${fecha}T12:00:00Z`).getUTCDay())
  const crecimiento = 1.12 - atras / 900 // los últimos meses rinden un poco más
  for (const campo of CAMPOS) {
    if (atras === 9 && campo === 3) continue // un olvido, para ver el aviso de cierres faltantes
    const total = Math.round((finDeSemana ? 420 : 240) * crecimiento * (0.6 + azar() * 0.8)) * 100
    const yape = Math.round((total * (0.25 + azar() * 0.6)) / 1000) * 1000
    const cuando = new Date(`${fecha}T23:${50 + campo}:00-05:00`)
    guardar('cierres', claveCierre(fecha, campo), `demo-${fecha}-${campo}`, 1, 'cierre', { yape, efectivo: total - yape }, { fecha, campo }, cuando)
  }
}
const academias: [string, number][] = [['Academia Los Tigres', 48000], ['Escuela Gol Perú', 125050], ['Club Juvenil Sur', 0]]
academias.forEach(([nombre, deuda], i) => guardar('academias', `demo-${i}`, `demo-academia-${i}`, 1, 'academia', { nombre, deuda, activa: true }, {}, new Date('2026-09-01T12:00:00Z')))
await escritor.close()
console.log(`Datos de ejemplo listos. Entra con usuario "admin" y contraseña "${clave}". Nada de esto es real.`)
