import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Timestamp, type Firestore } from 'firebase-admin/firestore'

const COLECCIONES = ['usuarios', 'cierres', 'otros', 'academias', 'historial'] as const
// Las cuentas no se restauran: Firebase no entrega contraseñas y se crean desde la web.
const RESTAURABLES = ['academias', 'cierres', 'otros', 'historial'] as const
const CONSERVAR = 30
const NOMBRE = /^respaldo-[\dTZ-]+\.json$/

type Documentos = Record<string, Record<string, unknown>>
interface Respaldo {
  formato: 1
  creadoEn: string
  colecciones: Partial<Record<(typeof COLECCIONES)[number], Documentos>> // los respaldos antiguos no traen "otros"
}

// Las fechas de Firestore se guardan como { $fecha: "..." } para poder recuperarlas.
function sinTimestamps(datos: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(datos).map(([clave, valor]) => (
    [clave, valor instanceof Timestamp ? { $fecha: valor.toDate().toISOString() } : valor]
  )))
}

function conTimestamps(datos: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(datos).map(([clave, valor]) => {
    const fecha = (valor as { $fecha?: string } | null)?.$fecha
    return [clave, fecha ? Timestamp.fromDate(new Date(fecha)) : valor]
  }))
}

export async function crearRespaldo(db: Firestore, carpeta: string, ahora = new Date()): Promise<string> {
  const listas = await Promise.all(COLECCIONES.map(async (coleccion) => {
    const { docs } = await db.collection(coleccion).get()
    return [coleccion, Object.fromEntries(docs.map((d) => [d.id, sinTimestamps(d.data())]))]
  }))
  const respaldo: Respaldo = {
    formato: 1, creadoEn: ahora.toISOString(), colecciones: Object.fromEntries(listas),
  }

  await mkdir(carpeta, { recursive: true })
  const ruta = join(carpeta, `respaldo-${ahora.toISOString().replace(/[:.]/g, '-')}.json`)
  // Se escribe aparte y se renombra: un corte de luz no deja un respaldo a medias.
  await writeFile(`${ruta}.tmp`, JSON.stringify(respaldo, null, 1), 'utf8')
  await rename(`${ruta}.tmp`, ruta)
  await borrarAntiguos(carpeta)
  return ruta
}

async function borrarAntiguos(carpeta: string): Promise<void> {
  const respaldos = (await readdir(carpeta)).filter((nombre) => NOMBRE.test(nombre)).sort()
  await Promise.all(respaldos.slice(0, -CONSERVAR).map((nombre) => rm(join(carpeta, nombre))))
}

// Solo restaura sobre una base vacía: así nunca pisa datos más recientes.
export async function restaurarRespaldo(db: Firestore, ruta: string): Promise<number> {
  const respaldo = JSON.parse(await readFile(ruta, 'utf8')) as Respaldo
  if (respaldo.formato !== 1) throw new Error('El archivo no es un respaldo de este sistema.')
  for (const coleccion of RESTAURABLES) {
    if (!(await db.collection(coleccion).limit(1).get()).empty) {
      throw new Error(`No se restauró nada: "${coleccion}" ya tiene datos.`)
    }
  }

  const escritor = db.bulkWriter()
  const escrituras: Promise<unknown>[] = []
  for (const coleccion of RESTAURABLES) {
    for (const [id, datos] of Object.entries(respaldo.colecciones[coleccion] ?? {})) {
      escrituras.push(escritor.create(db.collection(coleccion).doc(id), conTimestamps(datos)))
    }
  }
  await Promise.all([...escrituras, escritor.close()])
  return escrituras.length
}
