import type { Academia, Cierre, Fecha, OtroIngreso } from '@complejo/dominio'
import {
  collection, limit, onSnapshot, orderBy, query, where,
  type DocumentData, type Firestore, type Query, type Timestamp,
} from 'firebase/firestore'

export interface Lectura<T> {
  datos: T[]
  sinConfirmar: boolean // true = viene de la copia del equipo, puede no ser lo último
}

export interface LineaHistorial {
  id: string
  tipo: 'cierre' | 'otro' | 'academia'
  documento: string
  version: number
  anterior: Record<string, unknown> | null
  nuevo: Record<string, unknown>
  autorUid: string
  autorNombre: string
  actualizadoEn: Date | null
}

type Avisar<T> = (lectura: Lectura<T>) => void
type AlFallar = (error: Error) => void

function observar<T>(
  consulta: Query, convertir: (id: string, datos: DocumentData) => T, avisar: Avisar<T>, alFallar: AlFallar,
): () => void {
  return onSnapshot(consulta, { includeMetadataChanges: true }, (resultado) => {
    avisar({
      datos: resultado.docs.map((documento) => convertir(documento.id, documento.data())),
      sinConfirmar: resultado.metadata.fromCache,
    })
  }, alFallar)
}

export function observarCierres(db: Firestore, desde: Fecha, avisar: Avisar<Cierre>, alFallar: AlFallar) {
  const consulta = query(collection(db, 'cierres'), where('fecha', '>=', desde), orderBy('fecha', 'desc'))
  return observar(consulta, (_id, { fecha, campo, yape, efectivo, version }): Cierre => (
    { fecha, campo, yape, efectivo, version }
  ), avisar, alFallar)
}

export function observarOtros(db: Firestore, desde: Fecha, avisar: Avisar<OtroIngreso>, alFallar: AlFallar) {
  const consulta = query(collection(db, 'otros'), where('fecha', '>=', desde), orderBy('fecha', 'desc'))
  return observar(consulta, (id, { fecha, observacion, academiaId = null, descontado = 0, yape, efectivo, version }): OtroIngreso => (
    { id, fecha, observacion, academiaId, descontado, yape, efectivo, version }
  ), avisar, alFallar)
}

export function observarAcademias(db: Firestore, avisar: Avisar<Academia>, alFallar: AlFallar) {
  const consulta = query(collection(db, 'academias'), orderBy('nombre'))
  return observar(consulta, (id, { nombre, deuda, activa, version }): Academia => (
    { id, nombre, deuda, activa, version }
  ), avisar, alFallar)
}

export function observarHistorial(
  db: Firestore, cantidad: number, avisar: Avisar<LineaHistorial>, alFallar: AlFallar,
) {
  const consulta = query(collection(db, 'historial'), orderBy('actualizadoEn', 'desc'), limit(cantidad))
  return observar(consulta, (id, datos): LineaHistorial => ({
    id,
    tipo: datos.tipo,
    documento: datos.documento,
    version: datos.version,
    anterior: datos.anterior,
    nuevo: datos.nuevo,
    autorUid: datos.autorUid,
    autorNombre: datos.autorNombre,
    actualizadoEn: (datos.actualizadoEn as Timestamp | null)?.toDate() ?? null,
  }), avisar, alFallar)
}
