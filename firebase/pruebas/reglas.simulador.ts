import { readFileSync } from 'node:fs'
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, writeBatch, type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

let entorno: RulesTestEnvironment
const NOMBRES: Record<string, string> = { ana: 'Ana', jefe: 'Jefe', baja: 'Baja' }

beforeAll(async () => {
  entorno = await initializeTestEnvironment({
    projectId: 'demo-reglas',
    firestore: { rules: readFileSync('firebase/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  })
})
afterAll(() => entorno.cleanup())
beforeEach(async () => {
  await entorno.clearFirestore()
  await entorno.withSecurityRulesDisabled(async (libre) => {
    const db = libre.firestore() as unknown as Firestore
    await setDoc(doc(db, 'usuarios/ana'), { nombre: 'Ana', usuario: 'ana', rol: 'usuario', activo: true })
    await setDoc(doc(db, 'usuarios/jefe'), { nombre: 'Jefe', usuario: 'jefe', rol: 'admin', activo: true })
    await setDoc(doc(db, 'usuarios/baja'), { nombre: 'Baja', usuario: 'baja', rol: 'admin', activo: false })
  })
})

const como = (uid: string) => entorno.authenticatedContext(uid).firestore() as unknown as Firestore

interface Opciones {
  id?: string; fecha?: string; campo?: number; yape?: unknown; version?: number; anterior?: object | null
  autor?: string; autorNombre?: string; clave?: string; historial?: boolean; nuevoEnHistorial?: object; extra?: object
}
function guardarCierre(uid: string, o: Opciones = {}) {
  const db = como(uid)
  const { id = 'op1', fecha = '2026-12-01', campo = 1, yape = 100, version = 1, anterior = null } = o
  const clave = o.clave ?? `${fecha}_${campo}`
  const firma = {
    autorUid: o.autor ?? uid, autorNombre: o.autorNombre ?? NOMBRES[uid] ?? 'X', actualizadoEn: serverTimestamp(),
  }
  const lote = writeBatch(db)
  lote.set(doc(db, 'cierres', clave), { fecha, campo, yape, efectivo: 5, version, operacionId: id, ...firma, ...o.extra })
  if (o.historial !== false) {
    lote.set(doc(db, 'historial', id), {
      tipo: 'cierre', documento: clave, version, anterior, nuevo: o.nuevoEnHistorial ?? { yape, efectivo: 5 }, ...firma,
    })
  }
  return lote.commit()
}
function guardarAcademia(uid: string, id: string, version: number, anterior: object | null, nuevo: object) {
  const db = como(uid)
  const firma = { autorUid: uid, autorNombre: NOMBRES[uid], actualizadoEn: serverTimestamp() }
  const lote = writeBatch(db)
  lote.set(doc(db, 'academias/a1'), { ...nuevo, version, operacionId: id, ...firma })
  lote.set(doc(db, 'historial', id), { tipo: 'academia', documento: 'a1', version, anterior, nuevo, ...firma })
  return lote.commit()
}

describe('quién accede', () => {
  it('un usuario activo lee; un extraño, un desactivado y alguien sin sesión, no', async () => {
    await assertSucceeds(getDocs(collection(como('ana'), 'cierres')))
    for (const uid of ['extrano', 'baja']) {
      await assertFails(getDocs(collection(como(uid), 'cierres')))
      await assertFails(getDocs(collection(como(uid), 'historial')))
      await assertFails(guardarCierre(uid))
    }
    const anonimo = entorno.unauthenticatedContext().firestore() as unknown as Firestore
    await assertFails(getDocs(collection(anonimo, 'academias')))
  })
  it('nadie crea ni cambia fichas desde la app, ni siquiera el administrador', async () => {
    await assertFails(setDoc(doc(como('extrano'), 'usuarios/extrano'), { nombre: 'X', rol: 'admin', activo: true }))
    await assertFails(setDoc(doc(como('ana'), 'usuarios/ana'), { nombre: 'Ana', rol: 'admin', activo: true }))
    await assertFails(setDoc(doc(como('jefe'), 'usuarios/ana'), { nombre: 'Ana', rol: 'admin', activo: true }))
  })
  it('cada quien ve su ficha; solo el administrador ve las demás', async () => {
    await assertSucceeds(getDoc(doc(como('ana'), 'usuarios/ana')))
    await assertSucceeds(getDoc(doc(como('baja'), 'usuarios/baja')))
    await assertFails(getDoc(doc(como('ana'), 'usuarios/jefe')))
    await assertSucceeds(getDocs(collection(como('jefe'), 'usuarios')))
  })
})

describe('cierres', () => {
  it('se registran y cualquiera los corrige, con historial', async () => {
    await assertSucceeds(guardarCierre('ana'))
    await assertSucceeds(guardarCierre('jefe', { id: 'op2', yape: 200, version: 2, anterior: { yape: 100, efectivo: 5 } }))
  })
  it.each<[string, Opciones]>([
    ['sin historial', { historial: false }],
    ['con un historial que miente', { nuevoEnHistorial: { yape: 1, efectivo: 5 } }],
    ['a nombre de otra persona', { autor: 'jefe' }],
    ['con otro nombre', { autorNombre: 'Jefe' }],
    ['con monto negativo', { yape: -1 }],
    ['con decimales', { yape: 10.5 }],
    ['con texto', { yape: '100' }],
    ['en el campo 5', { campo: 5 }],
    ['con fecha futura', { fecha: '2099-01-01' }],
    ['con una clave que no corresponde', { clave: '2026-12-01_2' }],
    ['con versión inicial distinta de 1', { version: 2 }],
    ['con datos de más', { extra: { nota: 'x' } }],
  ])('rechaza un cierre %s', async (_caso, opciones) => {
    await assertFails(guardarCierre('ana', opciones))
  })
  it('rechaza versión vieja, "anterior" falso, reutilizar historial y borrar', async () => {
    await assertSucceeds(guardarCierre('ana'))
    const anterior = { yape: 100, efectivo: 5 }
    await assertFails(guardarCierre('ana', { id: 'op2', yape: 7, version: 1, anterior }))
    await assertFails(guardarCierre('ana', { id: 'op2', yape: 7, version: 2, anterior: { yape: 1, efectivo: 1 } }))
    await assertFails(guardarCierre('ana', { id: 'op1', yape: 7, version: 2, anterior }))
    await assertFails(deleteDoc(doc(como('jefe'), 'cierres/2026-12-01_1')))
    await assertFails(deleteDoc(doc(como('jefe'), 'historial/op1')))
    expect((await getDoc(doc(como('ana'), 'cierres/2026-12-01_1'))).data()?.yape).toBe(100)
  })
  it('rechaza historial suelto, sin un cambio real', async () => {
    await assertFails(setDoc(doc(como('ana'), 'historial/suelto'), {
      tipo: 'cierre', documento: '2026-12-01_1', version: 1, anterior: null, nuevo: {},
      autorUid: 'ana', autorNombre: 'Ana', actualizadoEn: serverTimestamp(),
    }))
  })
})

describe('academias', () => {
  const inicial = { nombre: 'Tigres', deuda: 1000, activa: true }
  it('el administrador las crea; un usuario solo cambia la deuda', async () => {
    await assertFails(guardarAcademia('ana', 'x1', 1, null, inicial))
    await assertSucceeds(guardarAcademia('jefe', 'x1', 1, null, inicial))
    await assertSucceeds(guardarAcademia('ana', 'x2', 2, inicial, { ...inicial, deuda: 500 }))
    const actual = { ...inicial, deuda: 500 }
    await assertFails(guardarAcademia('ana', 'x3', 3, actual, { ...actual, nombre: 'Otro' }))
    await assertFails(guardarAcademia('ana', 'x3', 3, actual, { ...actual, activa: false }))
    await assertFails(guardarAcademia('ana', 'x3', 3, actual, { ...actual, deuda: -1 }))
    await assertSucceeds(guardarAcademia('jefe', 'x3', 3, actual, { ...actual, nombre: 'Leones' }))
  })
})

describe('otros ingresos', () => {
  const inicial = { fecha: '2026-12-01', observacion: 'Alquiler', yape: 100, efectivo: 0 }
  function guardarOtro(uid: string, id: string, version: number, anterior: object | null, nuevo: object, enHistorial = nuevo) {
    const db = como(uid)
    const firma = { autorUid: uid, autorNombre: NOMBRES[uid] ?? 'X', actualizadoEn: serverTimestamp() }
    const lote = writeBatch(db)
    lote.set(doc(db, 'otros/o1'), { ...nuevo, version, operacionId: id, ...firma })
    lote.set(doc(db, 'historial', id), { tipo: 'otro', documento: 'o1', version, anterior, nuevo: enHistorial, ...firma })
    return lote.commit()
  }
  it('cualquier usuario activo los registra, corrige y quita; nadie los borra', async () => {
    for (const uid of ['extrano', 'baja']) await assertFails(guardarOtro(uid, 'x1', 1, null, inicial))
    await assertSucceeds(guardarOtro('ana', 'x1', 1, null, inicial))
    const corregido = { ...inicial, observacion: 'Alquiler del quincho', efectivo: 50 }
    await assertSucceeds(guardarOtro('jefe', 'x2', 2, inicial, corregido))
    await assertSucceeds(guardarOtro('ana', 'x3', 3, corregido, { ...corregido, yape: 0, efectivo: 0 }))
    await assertFails(deleteDoc(doc(como('jefe'), 'otros/o1')))
    await assertFails(getDocs(collection(como('extrano'), 'otros')))
  })
  it.each<[string, object]>([
    ['sin observación', { observacion: '' }], ['con una observación larguísima', { observacion: 'x'.repeat(121) }],
    ['con monto negativo', { yape: -1 }], ['con fecha futura', { fecha: '2099-01-01' }], ['con datos de más', { campo: 1 }],
  ])('rechaza uno %s', async (_caso, cambio) => {
    await assertFails(guardarOtro('ana', 'x1', 1, null, { ...inicial, ...cambio }))
  })
  it('rechaza cambiar la fecha, pisar una versión nueva o un historial que miente', async () => {
    await assertSucceeds(guardarOtro('ana', 'x1', 1, null, inicial))
    await assertFails(guardarOtro('ana', 'x2', 2, inicial, { ...inicial, fecha: '2026-12-02' }))
    await assertFails(guardarOtro('ana', 'x2', 1, inicial, { ...inicial, yape: 5 }))
    await assertFails(guardarOtro('ana', 'x2', 2, inicial, { ...inicial, yape: 5 }, { ...inicial, yape: 6 }))
  })

  // Un pago y la deuda que baja, en un solo lote. "deuda" es lo que queda debiendo.
  const academia = { nombre: 'Tigres', activa: true }
  function pagar(uid: string, id: string, version: number, anterior: object | null, nuevo: object, antes: number, deuda: number) {
    const db = como(uid)
    const firma = { autorUid: uid, autorNombre: NOMBRES[uid] ?? 'X', actualizadoEn: serverTimestamp() }
    const lote = writeBatch(db)
    lote.set(doc(db, 'otros/o1'), { ...nuevo, version, operacionId: id, ...firma })
    lote.set(doc(db, 'historial', id), { tipo: 'otro', documento: 'o1', version, anterior, nuevo, ...firma })
    if (antes !== deuda) {
      const linea = { version: version + 1, ...firma }
      lote.set(doc(db, 'academias/a1'), { ...academia, deuda, operacionId: `${id}-deuda`, ...linea })
      lote.set(doc(db, 'historial', `${id}-deuda`), { tipo: 'academia', documento: 'a1', anterior: { ...academia, deuda: antes }, nuevo: { ...academia, deuda }, ...linea })
    }
    return lote.commit()
  }
  it('el pago de una academia exige que su deuda baje lo mismo, y no se puede desligar', async () => {
    await assertSucceeds(guardarAcademia('jefe', 'a0', 1, null, { ...academia, deuda: 500 }))
    const pago = { ...inicial, academiaId: 'a1', descontado: 100 }
    await assertFails(pagar('ana', 'x1', 1, null, pago, 500, 500))
    await assertFails(pagar('ana', 'x1', 1, null, pago, 500, 300))
    await assertFails(pagar('ana', 'x1', 1, null, { ...pago, descontado: 200 }, 500, 300)) // más de lo que pagó
    await assertFails(pagar('ana', 'x1', 1, null, { ...inicial, descontado: 100 }, 500, 400))
    await assertFails(pagar('ana', 'x1', 1, null, { ...pago, academiaId: 'no-existe' }, 500, 400))
    await assertSucceeds(pagar('ana', 'x1', 1, null, pago, 500, 400))
    await assertFails(guardarOtro('ana', 'x2', 2, pago, inicial)) // como lo haría una app antigua
    await assertFails(guardarOtro('ana', 'x2', 2, pago, { ...pago, academiaId: 'a2' }))
    await assertSucceeds(pagar('jefe', 'x2', 2, pago, { ...pago, yape: 0, descontado: 0 }, 400, 500))
  })
  it('un ingreso ya anotado se puede marcar después como pago de una academia', async () => {
    await assertSucceeds(guardarAcademia('jefe', 'a0', 1, null, { ...academia, deuda: 500 }))
    await assertSucceeds(guardarAcademia('jefe', 'a00', 2, { ...academia, deuda: 500 }, { ...academia, deuda: 600 }))
    await assertSucceeds(guardarOtro('ana', 'x1', 1, null, inicial))
    await assertSucceeds(pagar('ana', 'x2', 2, inicial, { ...inicial, academiaId: 'a1', descontado: 100 }, 600, 500))
  })
})
