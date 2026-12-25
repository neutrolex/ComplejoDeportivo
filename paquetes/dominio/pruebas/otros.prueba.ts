import { expect, it } from 'vitest'
import {
  aplicarOtrosYDeudasPendientes, CAMPOS, compararDia, compararConMesAnterior, cuentasDelMes, decidirEnvio, descontarPago, errorDeOtro, resumirDia, resumirSemana,
  type Academia, type Cierre, type OperacionOtro, type OtroIngreso,
} from '../src/index.ts'

const FECHA = '2026-12-22'
const otro = (id: string, yape: number, efectivo: number, fecha = FECHA): OtroIngreso => ({ id, fecha, observacion: 'Alquiler', academiaId: null, descontado: 0, yape, efectivo, version: 1 })
const campos: Cierre[] = CAMPOS.map((campo) => ({ fecha: FECHA, campo, yape: 100, efectivo: 50, version: 1 }))
const operacion = (otroId: string, yape: number, observacion = 'Alquiler'): OperacionOtro => ({
  id: `op-${otroId}`, tipo: 'otro', otroId, fecha: FECHA, valor: { observacion, academiaId: null, yape, efectivo: 0 },
  versionBase: 1, reemplaza: [], autorUid: 'u1', autorNombre: 'Ana',
})

it('los otros ingresos suman al día, a la semana y al mes, sin mezclarse con los campos', () => {
  const ingresos = [...campos, otro('a', 30, 0), otro('b', 0, 70)]
  const dia = resumirDia(ingresos, FECHA)
  expect(dia.totales).toEqual({ yape: 430, efectivo: 270, total: 700 })
  expect(dia.otros.map(({ id }) => id)).toEqual(['a', 'b'])
  expect(dia.campos.every(({ cierre }) => cierre?.yape === 100)).toBe(true)
  expect(resumirSemana(ingresos, FECHA)[1]?.totales.total).toBe(700)
  expect(compararConMesAnterior(ingresos, FECHA).actual.total).toBe(700)

  const mes = cuentasDelMes(ingresos, FECHA, '2026-12-24')
  expect(mes.totales.total).toBe(700)
  expect(mes.promedioPorDia).toBe(700)
  expect(mes.otros).toEqual({ totales: { yape: 30, efectivo: 70, total: 100 }, promedioPorDia: 100 })
  expect(mes.campos[0]?.totales.total).toBe(150)
})

it('un ingreso extra de hoy no hace creer que los 4 campos ya cerraron', () => {
  const ingresos = [...campos.slice(0, 3), otro('a', 30, 0)]
  expect(cuentasDelMes(ingresos, FECHA, FECHA)).toMatchObject({ totales: { total: 480 }, diasTrabajados: 0 })
})

it('muestra lo pendiente y esconde lo que se quitó', () => {
  const vista = aplicarOtrosYDeudasPendientes([otro('a', 30, 0), otro('b', 5, 5), otro('c', 0, 0)], [], [operacion('b', 0), operacion('d', 90)])
  expect(vista.otros.map(({ id, yape }) => [id, yape])).toEqual([['a', 30], ['d', 90]])
})

it('cambiar solo la observación también cuenta como cambio', () => {
  const actual = { version: 1, operacionId: 'x', autorNombre: 'Juan', valor: { observacion: 'Alquiler', academiaId: null, yape: 90, efectivo: 0 } }
  expect(decidirEnvio(operacion('a', 90), actual)).toBe('ya-esta-igual')
  expect(decidirEnvio(operacion('a', 90, 'Torneo'), actual)).toBe('escribir')
  expect(decidirEnvio(operacion('a', 90, 'Torneo'), { ...actual, version: 2 })).toBe('choque')
})

it('exige observación y algún monto', () => {
  expect(errorDeOtro(otro('a', 1, 0), FECHA)).toBeNull()
  expect(errorDeOtro({ ...otro('a', 1, 0), observacion: '  ' }, FECHA)).toMatch(/observación/)
  expect(errorDeOtro(otro('a', 0, 0), FECHA)).toMatch(/cuánto/)
  expect(errorDeOtro(otro('a', 1, 0, '2026-12-23'), FECHA)).toMatch(/futuro/)
})

it('un pago descuenta la deuda sin bajar de cero, y al quitarlo la devuelve', () => {
  const pago = (total: number) => ({ observacion: 'Pago', academiaId: 'a1', yape: total, efectivo: 0 })
  expect(descontarPago(500, null, pago(200))).toEqual({ deuda: 300, descontado: 200 })
  expect(descontarPago(500, null, pago(800))).toEqual({ deuda: 0, descontado: 500 })
  expect(descontarPago(0, { ...pago(800), descontado: 500 }, pago(0))).toEqual({ deuda: 500, descontado: 0 })
  expect(descontarPago(300, { ...pago(200), descontado: 200 }, pago(50))).toEqual({ deuda: 450, descontado: 50 })
  expect(descontarPago(500, null, { ...pago(200), academiaId: null })).toEqual({ deuda: 500, descontado: 0 })
})

it('sin internet, la deuda ya refleja en orden los pagos y las deudas nuevas', () => {
  const academia: Academia = { id: 'a1', nombre: 'Tigres', deuda: 1000, activa: true, version: 1 }
  const base = { versionBase: 0, reemplaza: [], autorUid: 'u1', autorNombre: 'Ana' }
  const pago = operacion('p', 300)
  const vista = aplicarOtrosYDeudasPendientes([], [academia], [
    { ...pago, valor: { ...pago.valor, academiaId: 'a1' } },
    { ...base, id: 'c', tipo: 'cargo', academiaId: 'a1', valor: { suma: 50 } },
  ])
  expect(vista.academias[0]?.deuda).toBe(750)
  expect(vista.otros[0]).toMatchObject({ academiaId: 'a1', descontado: 300 })
})

it('compara el día con los mismos días de semanas anteriores', () => {
  const ingresos = [...campos, otro('a', 100, 0, '2026-12-15'), otro('b', 300, 0, '2026-12-08'), otro('c', 999, 0, '2026-12-21')]
  expect(compararDia(ingresos, FECHA)).toEqual({ semanaPasada: 100, promedio: 200, mejorCampo: { campo: 1, total: 150 } })
  expect(compararDia([], FECHA)).toEqual({ semanaPasada: null, promedio: null, mejorCampo: null })
})
