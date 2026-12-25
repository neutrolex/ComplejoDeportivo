import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDoc, getDocs, setDoc, type Firestore } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { crearAcademia, editarAcademia } from '../src/academias.ts'
import { abrirAlmacen, type AlmacenPendientes } from '../src/pendientes/almacen.ts'
import { ColaPendientes } from '../src/pendientes/cola.ts'
import { enviarOperacion } from '../src/pendientes/enviar.ts'

// Dos "celulares" con su propia cola, contra una base con las reglas reales.
let entorno: RulesTestEnvironment
let numero = 0
const FECHA = '2026-12-01'
const sinInternet = () => Promise.reject(Object.assign(new Error('sin internet'), { code: 'unavailable' }))

beforeAll(async () => {
  entorno = await initializeTestEnvironment({
    projectId: 'demo-cola',
    firestore: { rules: readFileSync('firebase/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  })
})
afterAll(() => entorno.cleanup())
beforeEach(async () => {
  await entorno.clearFirestore()
  await entorno.withSecurityRulesDisabled(async (libre) => {
    const db = libre.firestore() as unknown as Firestore
    await setDoc(doc(db, 'usuarios/ana'), { nombre: 'Ana', usuario: 'ana', rol: 'usuario', activo: true })
    await setDoc(doc(db, 'usuarios/juan'), { nombre: 'Juan', usuario: 'juan', rol: 'admin', activo: true })
  })
})

interface Celular { db: Firestore; almacen: AlmacenPendientes; cola: ColaPendientes; red: { hay: boolean } }
function celular(uid: 'ana' | 'juan', almacen = abrirAlmacen(`prueba-${numero++}`)): Celular {
  const db = entorno.authenticatedContext(uid).firestore() as unknown as Firestore
  const red = { hay: true }
  const autor = { uid, nombre: uid === 'ana' ? 'Ana' : 'Juan' }
  const cola = new ColaPendientes(almacen, autor, (op) => (red.hay ? enviarOperacion(db, op) : sinInternet()))
  return { db, almacen, cola, red }
}
const leer = async (db: Firestore, campo = 1) => (await getDoc(doc(db, 'cierres', `${FECHA}_${campo}`))).data()
const lineas = async (db: Firestore) => (await getDocs(collection(db, 'historial'))).size

it('con internet se sube directo y no queda nada pendiente', async () => {
  const ana = celular('ana')
  await ana.cola.registrarCierre(FECHA, 1, { yape: 100, efectivo: 50 }, 0)
  await ana.cola.procesar()
  expect(await leer(ana.db)).toMatchObject({ yape: 100, efectivo: 50, version: 1, autorNombre: 'Ana' })
  expect(await ana.cola.listar()).toEqual([])
})

it('sin internet espera, sobrevive al cierre de la app y se envía una sola vez', async () => {
  const antes = celular('ana')
  antes.red.hay = false
  await antes.cola.registrarCierre(FECHA, 1, { yape: 100, efectivo: 50 }, 0)
  await antes.cola.registrarCierre(FECHA, 2, { yape: 10, efectivo: 0 }, 0)
  await antes.cola.procesar()
  expect(await leer(antes.db)).toBeUndefined()

  const despues = celular('ana', antes.almacen) // la app se cerró y se volvió a abrir
  expect(await despues.cola.listar()).toHaveLength(2)
  await Promise.all([despues.cola.procesar(), despues.cola.procesar()])
  expect(await despues.cola.listar()).toEqual([])
  expect(await lineas(despues.db)).toBe(2)
})

it('si se perdió la respuesta, reenviar no duplica', async () => {
  const ana = celular('ana')
  let perder = true
  const cola = new ColaPendientes(ana.almacen, { uid: 'ana', nombre: 'Ana' }, async (op) => {
    const resultado = await enviarOperacion(ana.db, op)
    if (perder) { perder = false; return sinInternet() }
    return resultado
  })
  await cola.registrarCierre(FECHA, 1, { yape: 100, efectivo: 50 }, 0)
  await cola.procesar()
  expect(await cola.listar()).toHaveLength(1)

  // Y si además se corrige antes de reenviar, no choca consigo misma.
  await cola.registrarCierre(FECHA, 1, { yape: 120, efectivo: 50 }, 0)
  await cola.procesar()
  expect(await cola.listar()).toEqual([])
  expect(await leer(ana.db)).toMatchObject({ yape: 120, version: 2 })
  expect(await lineas(ana.db)).toBe(2)
})

it('corregir mientras se envía el anterior termina con el último monto', async () => {
  const ana = celular('ana')
  let corregir = true
  const cola: ColaPendientes = new ColaPendientes(ana.almacen, { uid: 'ana', nombre: 'Ana' }, async (op) => {
    if (corregir) { corregir = false; await cola.registrarCierre(FECHA, 1, { yape: 999, efectivo: 0 }, 0) }
    return enviarOperacion(ana.db, op)
  })
  await cola.registrarCierre(FECHA, 1, { yape: 1, efectivo: 0 }, 0)
  await cola.procesar()
  expect(await leer(ana.db)).toMatchObject({ yape: 999, version: 2 })
  expect(await cola.listar()).toEqual([])
})

it('un choque no pisa al otro: se elige con cuál quedarse', async () => {
  const [ana, juan] = [celular('ana'), celular('juan')]
  await ana.cola.registrarCierre(FECHA, 1, { yape: 100, efectivo: 0 }, 0)
  await juan.cola.registrarCierre(FECHA, 1, { yape: 300, efectivo: 0 }, 0)
  await juan.cola.registrarCierre(FECHA, 2, { yape: 5, efectivo: 0 }, 0)
  await ana.cola.procesar()
  await juan.cola.procesar()

  const [choque] = await juan.cola.listar()
  expect(choque).toMatchObject({ estado: 'choque', actual: { autorNombre: 'Ana', valor: { yape: 100 } } })
  expect((await leer(juan.db))?.yape).toBe(100)
  expect((await leer(juan.db, 2))?.yape).toBe(5) // un choque no frena a los demás

  // Volver a escribir encima sin resolver el choque tampoco pisa.
  await juan.cola.registrarCierre(FECHA, 1, { yape: 301, efectivo: 0 }, 0)
  await juan.cola.procesar()
  expect((await leer(juan.db))?.yape).toBe(100)

  await juan.cola.conservarMio(choque?.clave ?? '')
  await juan.cola.procesar()
  expect(await leer(juan.db)).toMatchObject({ yape: 301, version: 2 })
  expect(await juan.cola.listar()).toEqual([])
})

it('descartar en un choque deja lo de la otra persona', async () => {
  const [ana, juan] = [celular('ana'), celular('juan')]
  await ana.cola.registrarCierre(FECHA, 1, { yape: 100, efectivo: 0 }, 0)
  await juan.cola.registrarCierre(FECHA, 1, { yape: 300, efectivo: 0 }, 0)
  await ana.cola.procesar()
  await juan.cola.procesar()
  await juan.cola.descartar((await juan.cola.listar())[0]?.clave ?? '')
  expect(await juan.cola.listar()).toEqual([])
  expect((await leer(juan.db))?.yape).toBe(100)
})

it('los pendientes de una persona no salen con la sesión de otra', async () => {
  const ana = celular('ana')
  ana.red.hay = false
  await ana.cola.registrarCierre(FECHA, 1, { yape: 100, efectivo: 0 }, 0)
  const juan = celular('juan', ana.almacen)
  await juan.cola.procesar()
  expect(await juan.cola.listar()).toEqual([])
  expect(await ana.cola.listar()).toHaveLength(1)
})

it('un registro que la base no acepta queda marcado, no se pierde', async () => {
  const ana = celular('ana')
  await ana.cola.registrarCierre('2099-01-01', 1, { yape: 100, efectivo: 0 }, 0)
  await ana.cola.procesar()
  expect(await ana.cola.listar()).toMatchObject([{ estado: 'rechazado' }])
})

it('academias: se crean, cambia la deuda por la cola y se renombran sin perderla', async () => {
  const [ana, juan] = [celular('ana'), celular('juan')]
  const autor = { uid: 'juan', nombre: 'Juan' }
  const id = await crearAcademia(juan.db, autor, ' Tigres ', 50000)
  await ana.cola.registrarDeuda(id, 20000, 1)
  await ana.cola.procesar()
  await editarAcademia(juan.db, autor, id, { nombre: 'Leones' })
  const academia = (await getDoc(doc(ana.db, 'academias', id))).data()
  expect(academia).toMatchObject({ nombre: 'Leones', deuda: 20000, activa: true, version: 3 })
  expect((await getDocs(collection(ana.db, 'cierres'))).size).toBe(0) // la deuda no toca los ingresos
})

it('otros ingresos: se agregan sin internet, se corrigen y se quitan, y un choque no pisa', async () => {
  const [ana, juan] = [celular('ana'), celular('juan')]
  const otro = async () => (await getDoc(doc(ana.db, 'otros/o1'))).data()
  ana.red.hay = false
  await ana.cola.registrarOtro('o1', FECHA, { observacion: 'Alquiler', academiaId: null, yape: 100, efectivo: 0 }, 0)
  await ana.cola.procesar()
  ana.red.hay = true
  await ana.cola.procesar()
  expect(await otro()).toMatchObject({ fecha: FECHA, observacion: 'Alquiler', yape: 100, version: 1 })

  await ana.cola.registrarOtro('o1', FECHA, { observacion: 'Alquiler del quincho', academiaId: null, yape: 100, efectivo: 0 }, 1)
  await ana.cola.procesar()
  await juan.cola.registrarOtro('o1', FECHA, { observacion: 'Torneo', academiaId: null, yape: 100, efectivo: 0 }, 1)
  await juan.cola.procesar()
  const [choque] = await juan.cola.listar()
  expect(choque).toMatchObject({ estado: 'choque', actual: { valor: { observacion: 'Alquiler del quincho' } } })
  await juan.cola.descartar(choque?.clave ?? '')

  await juan.cola.registrarOtro('o1', FECHA, { observacion: 'Alquiler del quincho', academiaId: null, yape: 0, efectivo: 0 }, 2)
  await juan.cola.procesar()
  expect(await otro()).toMatchObject({ yape: 0, efectivo: 0, version: 3 })
  expect(await lineas(ana.db)).toBe(3)

  // Agregado y quitado antes de tener internet: llega ya quitado, sin error.
  await ana.cola.registrarOtro('o2', FECHA, { observacion: 'Error', academiaId: null, yape: 5, efectivo: 0 }, 0)
  await ana.cola.registrarOtro('o2', FECHA, { observacion: 'Error', academiaId: null, yape: 0, efectivo: 0 }, 0)
  await ana.cola.procesar()
  expect(await ana.cola.listar()).toEqual([])
})

it('el pago de una academia baja su deuda; corregirlo o quitarlo la recalcula', async () => {
  const [ana, juan] = [celular('ana'), celular('juan')]
  const id = await crearAcademia(juan.db, { uid: 'juan', nombre: 'Juan' }, 'Tigres', 10000)
  const deuda = async () => (await getDoc(doc(ana.db, 'academias', id))).data()?.deuda
  const pago = async (celu: Celular, yape: number, version: number, observacion = 'Pago') => {
    await celu.cola.registrarOtro('p1', FECHA, { observacion, academiaId: id, yape, efectivo: 0 }, version)
    await celu.cola.procesar()
    expect(await celu.cola.listar()).toEqual([])
  }
  await pago(ana, 3000, 0)
  expect(await deuda()).toBe(7000)
  await pago(juan, 5000, 1)
  expect(await deuda()).toBe(5000)
  await pago(ana, 15000, 2) // pagó de más: la deuda queda en cero, no negativa
  expect(await deuda()).toBe(0)
  expect((await getDoc(doc(ana.db, 'otros/p1'))).data()).toMatchObject({ yape: 15000, descontado: 10000 })
  await juan.cola.registrarCargo(id, 2000)
  await juan.cola.procesar()
  await pago(ana, 15000, 3, 'Pago de diciembre') // cambiar solo el texto no toca la deuda nueva
  expect(await deuda()).toBe(2000)
  await pago(ana, 0, 4)
  expect(await deuda()).toBe(12000)
})

it('las deudas nuevas y los pagos de dos personas sin internet se suman, sin choques ni duplicados', async () => {
  const [ana, juan] = [celular('ana'), celular('juan')]
  const id = await crearAcademia(juan.db, { uid: 'juan', nombre: 'Juan' }, 'Tigres', 10000)
  const academia = async () => (await getDoc(doc(ana.db, 'academias', id))).data()
  let perder = true
  const inestable = new ColaPendientes(ana.almacen, { uid: 'ana', nombre: 'Ana' }, async (op) => {
    const resultado = await enviarOperacion(ana.db, op)
    if (perder) { perder = false; return sinInternet() } // llegó, pero se perdió la respuesta
    return resultado
  })
  await inestable.registrarCargo(id, 500)
  await inestable.registrarCargo(id, 500)
  await inestable.registrarOtro('p1', FECHA, { observacion: 'Pago', academiaId: id, yape: 1000, efectivo: 0 }, 0)
  await juan.cola.registrarCargo(id, 300)
  await inestable.procesar()
  await juan.cola.procesar()
  await inestable.procesar()
  expect(await inestable.listar()).toEqual([])
  expect(await academia()).toMatchObject({ deuda: 10300, version: 5 })
})

it('corregir el total después de un pago propio en espera no choca; si otro la cambió, sí avisa', async () => {
  const [ana, juan] = [celular('ana'), celular('juan')]
  const id = await crearAcademia(juan.db, { uid: 'juan', nombre: 'Juan' }, 'Tigres', 10000)
  const anotar = async () => {
    await ana.cola.registrarOtro(`p${numero++}`, FECHA, { observacion: 'Pago', academiaId: id, yape: 1000, efectivo: 0 }, 0)
    await ana.cola.registrarCargo(id, 200)
  }
  await ana.cola.registrarDeuda(id, 9999, 1)
  await anotar()
  await ana.cola.registrarDeuda(id, 9000, 1)
  await ana.cola.procesar()
  expect(await ana.cola.listar()).toEqual([])
  expect((await getDoc(doc(ana.db, 'academias', id))).data()).toMatchObject({ deuda: 9000, version: 4 })

  await anotar()
  await ana.cola.registrarDeuda(id, 8000, 4)
  await juan.cola.registrarCargo(id, 700)
  await juan.cola.procesar()
  await ana.cola.procesar()
  expect(await ana.cola.listar()).toMatchObject([{ estado: 'choque', actual: { valor: { deuda: 8900 } } }])
})
