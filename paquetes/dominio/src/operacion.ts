import type { Academia } from './academia.ts'
import { claveCierre, type Campo, type Cierre, type Montos } from './cierre.ts'
import type { Centimos } from './dinero.ts'
import type { Fecha } from './fechas.ts'

// Una operación es un cambio que alguien confirmó y que debe llegar a la base de datos.
interface OperacionBase {
  id: string // único: permite reenviar sin duplicar
  autorUid: string
  autorNombre: string
  versionBase: number // versión que la persona estaba viendo; 0 = no existía
  reemplaza: string[] // operaciones propias anteriores sobre lo mismo, quizá ya enviadas
}
export interface OperacionCierre extends OperacionBase {
  tipo: 'cierre'
  fecha: Fecha
  campo: Campo
  valor: Montos
}
export interface OperacionDeuda extends OperacionBase {
  tipo: 'academia'
  academiaId: string
  valor: { deuda: Centimos }
}
export type Operacion = OperacionCierre | OperacionDeuda

export interface EstadoActual {
  version: number
  operacionId: string
  autorNombre: string
  valor: Montos | { deuda: Centimos }
}

export type Decision = 'escribir' | 'ya-esta-igual' | 'choque'

// Identifica qué se está cambiando. Solo hay una operación pendiente por documento.
export function documentoDe(operacion: Operacion): string {
  return operacion.tipo === 'cierre'
    ? claveCierre(operacion.fecha, operacion.campo)
    : operacion.academiaId
}

export function mismoValor(a: EstadoActual['valor'], b: EstadoActual['valor']): boolean {
  if ('deuda' in a || 'deuda' in b) return 'deuda' in a && 'deuda' in b && a.deuda === b.deuda
  return a.yape === b.yape && a.efectivo === b.efectivo
}

// Regla central del envío: nunca pisar en silencio lo que registró otra persona.
export function decidirEnvio(operacion: Operacion, actual: EstadoActual | null): Decision {
  if (!actual) return 'escribir'
  if (mismoValor(operacion.valor, actual.valor)) return 'ya-esta-igual'
  if (actual.version === operacion.versionBase) return 'escribir'
  if (operacion.reemplaza.includes(actual.operacionId)) return 'escribir'
  return 'choque'
}

// Lo que se ve en pantalla: lo descargado más lo que aún no se pudo enviar.
export function aplicarCierresPendientes(
  cierres: readonly Cierre[], pendientes: readonly Operacion[],
): Cierre[] {
  const porClave = new Map(cierres.map((cierre) => [claveCierre(cierre.fecha, cierre.campo), cierre]))
  for (const operacion of pendientes) {
    if (operacion.tipo !== 'cierre') continue
    const { fecha, campo, valor, versionBase } = operacion
    porClave.set(claveCierre(fecha, campo), { fecha, campo, ...valor, version: versionBase })
  }
  return [...porClave.values()]
}

export function aplicarDeudasPendientes(
  academias: readonly Academia[], pendientes: readonly Operacion[],
): Academia[] {
  return academias.map((academia) => {
    const operacion = pendientes.find((p) => p.tipo === 'academia' && p.academiaId === academia.id)
    return operacion?.tipo === 'academia' ? { ...academia, deuda: operacion.valor.deuda } : academia
  })
}
