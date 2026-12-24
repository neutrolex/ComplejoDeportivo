import { sumarMontos, type Cierre, type Montos } from './cierre.ts'
import { esMontoValido } from './dinero.ts'
import { esFechaValida, type Fecha } from './fechas.ts'

export const OBSERVACION_MAXIMA = 120

// Dinero que entró al complejo pero no viene de un campo: alquileres, pagos de academias…
// La observación dice qué fue. Puede haber varios en un mismo día.
export interface ValorOtro extends Montos {
  observacion: string
}
export interface OtroIngreso extends ValorOtro {
  id: string
  fecha: Fecha
  version: number
}

// Todo lo que suma al día: los cierres de los campos y los otros ingresos.
export type Ingreso = Cierre | OtroIngreso

export function esCierre(ingreso: Ingreso): ingreso is Cierre {
  return 'campo' in ingreso
}

// Nada se borra de la base: quitar un ingreso es dejarlo en cero. Queda en el historial.
export function estaQuitado(montos: Montos): boolean {
  return sumarMontos([montos]).total === 0
}

// Devuelve el motivo del rechazo, o null si el ingreso es correcto.
export function errorDeOtro(otro: Omit<OtroIngreso, 'id' | 'version'>, jornadaActual: Fecha): string | null {
  if (!esFechaValida(otro.fecha)) return 'La fecha no es válida.'
  if (otro.fecha > jornadaActual) return 'No se puede registrar un ingreso de un día futuro.'
  const observacion = otro.observacion.trim()
  if (!observacion) return 'Escribe en la observación de qué fue el ingreso.'
  if (observacion.length > OBSERVACION_MAXIMA) return `La observación puede tener hasta ${OBSERVACION_MAXIMA} letras.`
  if (!esMontoValido(otro.yape) || !esMontoValido(otro.efectivo)) return 'El monto no es válido.'
  if (estaQuitado(otro)) return 'Escribe cuánto entró, en Yape o en efectivo.'
  return null
}
