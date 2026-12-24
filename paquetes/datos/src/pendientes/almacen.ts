import type { EstadoActual, Operacion } from '@complejo/dominio'
import { Dexie, type EntityTable } from 'dexie'

export interface Pendiente {
  clave: string // autor + documento: solo hay un pendiente por documento
  autorUid: string
  creadoEn: number
  operacion: Operacion
  estado: 'en-espera' | 'choque' | 'rechazado'
  actual?: EstadoActual // en un choque: lo que registró la otra persona
}

export type AlmacenPendientes = Dexie & { pendientes: EntityTable<Pendiente, 'clave'> }

// Se guarda en el equipo: sobrevive aunque se cierre la app o se apague el celular.
export function abrirAlmacen(nombre = 'complejo-pendientes'): AlmacenPendientes {
  const base = new Dexie(nombre) as AlmacenPendientes
  base.version(1).stores({ pendientes: 'clave, autorUid' })
  return base
}
