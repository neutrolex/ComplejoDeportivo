import type { Academia } from '@complejo/dominio'
import { collection, doc, runTransaction, serverTimestamp, type Firestore } from 'firebase/firestore'

export type DatosAcademia = Pick<Academia, 'nombre' | 'deuda' | 'activa'>
interface Autor { uid: string; nombre: string }

// Crear, renombrar o desactivar: solo el administrador y con conexión.
// La deuda de una academia existente se cambia por la cola de pendientes.
export async function crearAcademia(db: Firestore, autor: Autor, nombre: string, deuda: number): Promise<string> {
  const referencia = doc(collection(db, 'academias'))
  await guardar(db, autor, referencia.id, () => ({ nombre: nombre.trim(), deuda, activa: true }))
  return referencia.id
}

export async function editarAcademia(
  db: Firestore, autor: Autor, id: string, cambios: Partial<Pick<Academia, 'nombre' | 'activa'>>,
): Promise<void> {
  await guardar(db, autor, id, (anterior) => {
    if (!anterior) throw new Error('La academia no existe.')
    return { ...anterior, ...cambios, nombre: (cambios.nombre ?? anterior.nombre).trim() }
  })
}

async function guardar(
  db: Firestore, autor: Autor, id: string, calcular: (anterior: DatosAcademia | null) => DatosAcademia,
): Promise<void> {
  const operacionId = crypto.randomUUID()
  await runTransaction(db, async (transaccion) => {
    const referencia = doc(db, 'academias', id)
    const datos = (await transaccion.get(referencia)).data()
    const anterior = datos ? { nombre: datos.nombre, deuda: datos.deuda, activa: datos.activa } : null
    const nuevo = calcular(anterior)
    const version = (datos?.version ?? 0) + 1
    const firma = { autorUid: autor.uid, autorNombre: autor.nombre, actualizadoEn: serverTimestamp() }
    transaccion.set(referencia, { ...nuevo, version, operacionId, ...firma })
    transaccion.set(doc(db, 'historial', operacionId), {
      tipo: 'academia', documento: id, version, anterior, nuevo, ...firma,
    })
  })
}
