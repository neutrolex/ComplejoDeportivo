import { sumarMontos, type Cierre, type Montos } from './cierre.ts'
import { esMontoValido, type Centimos } from './dinero.ts'
import { esFechaValida, type Fecha } from './fechas.ts'

export const OBSERVACION_MAXIMA = 120

// Dinero que entró al complejo pero no viene de un campo: alquileres, pagos de academias…
// La observación dice qué fue. Puede haber varios en un mismo día.
export interface ValorOtro extends Montos {
  observacion: string
  academiaId: string | null // si es el pago de una academia, cuál. null = no lo es
}
export interface OtroIngreso extends ValorOtro {
  id: string
  fecha: Fecha
  descontado: Centimos // cuánto bajó la deuda de esa academia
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

// Cuánto queda debiendo la academia al agregar, corregir o quitar un pago suyo.
// La deuda nunca baja de cero: si pagó de más, solo se descuenta lo que debía.
export function descontarPago(
  deuda: Centimos, anterior: (ValorOtro & { descontado: Centimos }) | null, nuevo: ValorOtro,
): { deuda: Centimos; descontado: Centimos } {
  if (!nuevo.academiaId) return { deuda, descontado: 0 }
  const previo = anterior?.academiaId === nuevo.academiaId ? anterior : null
  const total = sumarMontos([nuevo]).total
  if (previo && sumarMontos([previo]).total === total) return { deuda, descontado: previo.descontado }
  const sinEstePago = deuda + (previo?.descontado ?? 0)
  const descontado = Math.min(total, sinEstePago)
  return { deuda: sinEstePago - descontado, descontado }
}

// Devuelve el motivo del rechazo, o null si el ingreso es correcto.
export function errorDeOtro(otro: Omit<OtroIngreso, 'id' | 'version' | 'descontado' | 'academiaId'>, jornadaActual: Fecha): string | null {
  if (!esFechaValida(otro.fecha)) return 'La fecha no es válida.'
  if (otro.fecha > jornadaActual) return 'No se puede registrar un ingreso de un día futuro.'
  const observacion = otro.observacion.trim()
  if (!observacion) return 'Escribe en la observación de qué fue el ingreso.'
  if (observacion.length > OBSERVACION_MAXIMA) return `La observación puede tener hasta ${OBSERVACION_MAXIMA} letras.`
  if (!esMontoValido(otro.yape) || !esMontoValido(otro.efectivo)) return 'El monto no es válido.'
  if (estaQuitado(otro)) return 'Escribe cuánto entró, en Yape o en efectivo.'
  return null
}
