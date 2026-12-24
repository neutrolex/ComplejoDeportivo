import { esMontoValido, type Centimos } from './dinero.ts'
import { esFechaValida, type Fecha } from './fechas.ts'

export const CAMPOS = [1, 2, 3, 4] as const
export type Campo = (typeof CAMPOS)[number]

export interface Montos {
  yape: Centimos
  efectivo: Centimos
}

// Lo que ingresó un campo en un día. Solo existe uno por fecha y campo.
export interface Cierre extends Montos {
  fecha: Fecha
  campo: Campo
  version: number // aumenta en 1 con cada corrección
}

export interface Totales extends Montos {
  total: Centimos
}

export function claveCierre(fecha: Fecha, campo: Campo): string {
  return `${fecha}_${campo}`
}

export function sumarMontos(lista: readonly Montos[]): Totales {
  let yape = 0
  let efectivo = 0
  for (const montos of lista) {
    yape += montos.yape
    efectivo += montos.efectivo
  }
  return { yape, efectivo, total: yape + efectivo }
}

// Devuelve el motivo del rechazo, o null si el cierre es correcto.
export function errorDeCierre(cierre: Omit<Cierre, 'version'>, jornadaActual: Fecha): string | null {
  if (!esFechaValida(cierre.fecha)) return 'La fecha no es válida.'
  if (cierre.fecha > jornadaActual) return 'No se puede registrar un cierre de un día futuro.'
  if (!CAMPOS.includes(cierre.campo)) return 'El campo debe ser del 1 al 4.'
  if (!esMontoValido(cierre.yape)) return 'El monto de Yape no es válido.'
  if (!esMontoValido(cierre.efectivo)) return 'El monto en efectivo no es válido.'
  return null
}
