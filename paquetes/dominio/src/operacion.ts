import type { Academia } from './academia.ts'
import { claveCierre, type Campo, type Cierre, type Montos } from './cierre.ts'
import type { Centimos } from './dinero.ts'
import type { Fecha } from './fechas.ts'
import { descontarPago, estaQuitado, type OtroIngreso, type ValorOtro } from './otros.ts'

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
// Una deuda nueva que se suma a lo que ya debía. Como suma, no choca con lo que anoten otros.
export interface OperacionCargo extends OperacionBase {
  tipo: 'cargo'
  academiaId: string
  valor: { suma: Centimos }
}
export interface OperacionOtro extends OperacionBase {
  tipo: 'otro'
  otroId: string
  fecha: Fecha
  valor: ValorOtro
}
export type Operacion = OperacionCierre | OperacionDeuda | OperacionCargo | OperacionOtro

export interface EstadoActual {
  version: number
  operacionId: string
  autorNombre: string
  valor: Montos | ValorOtro | { deuda: Centimos }
}

export type Decision = 'escribir' | 'ya-esta-igual' | 'choque'

// Identifica qué se está cambiando. Solo hay una operación pendiente por documento,
// salvo las deudas nuevas: cada una se suma aparte.
export function documentoDe(operacion: Operacion): string {
  switch (operacion.tipo) {
    case 'cierre': return claveCierre(operacion.fecha, operacion.campo)
    case 'otro': return operacion.otroId
    case 'academia': return operacion.academiaId
    case 'cargo': return operacion.id
  }
}

export function mismoValor(a: EstadoActual['valor'], b: EstadoActual['valor']): boolean {
  if ('deuda' in a || 'deuda' in b) return 'deuda' in a && 'deuda' in b && a.deuda === b.deuda
  const detalle = (valor: Montos | ValorOtro) => ('observacion' in valor ? `${valor.academiaId ?? ''}/${valor.observacion}` : null)
  return a.yape === b.yape && a.efectivo === b.efectivo && detalle(a) === detalle(b)
}

// Regla central del envío: nunca pisar en silencio lo que registró otra persona.
export function decidirEnvio(operacion: Exclude<Operacion, OperacionCargo>, actual: EstadoActual | null): Decision {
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

// Los otros ingresos y las deudas van juntos: el pago de una academia cambia los dos.
// Los ingresos que alguien quitó no se muestran.
export function aplicarOtrosYDeudasPendientes(
  otros: readonly OtroIngreso[], academias: readonly Academia[], pendientes: readonly Operacion[],
): { otros: OtroIngreso[]; academias: Academia[] } {
  const otroPorId = new Map(otros.map((otro) => [otro.id, otro]))
  const academiaPorId = new Map(academias.map((academia) => [academia.id, academia]))
  const cambiarDeuda = (id: string | null, calcular: (deuda: Centimos) => Centimos) => {
    const academia = id ? academiaPorId.get(id) : undefined
    if (academia) academiaPorId.set(academia.id, { ...academia, deuda: calcular(academia.deuda) })
  }
  for (const operacion of pendientes) {
    if (operacion.tipo === 'academia') cambiarDeuda(operacion.academiaId, () => operacion.valor.deuda)
    else if (operacion.tipo === 'cargo') cambiarDeuda(operacion.academiaId, (deuda) => deuda + operacion.valor.suma)
    else if (operacion.tipo === 'otro') {
      const { otroId: id, fecha, versionBase } = operacion
      // Los registros que esperaban desde la versión 1.1.0 de la app no traen academia.
      const valor = { ...operacion.valor, academiaId: operacion.valor.academiaId ?? null }
      const anterior = otroPorId.get(id) ?? null
      let descontado = 0
      cambiarDeuda(valor.academiaId, (deuda) => {
        const pago = descontarPago(deuda, anterior, valor)
        descontado = pago.descontado
        return pago.deuda
      })
      otroPorId.set(id, { id, fecha, ...valor, descontado, version: versionBase })
    }
  }
  return {
    otros: [...otroPorId.values()].filter((otro) => !estaQuitado(otro)),
    academias: academias.map((academia) => academiaPorId.get(academia.id) ?? academia),
  }
}
