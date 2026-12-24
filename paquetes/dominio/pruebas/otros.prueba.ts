import { expect, it } from 'vitest'
import {
  aplicarOtrosPendientes, CAMPOS, compararConMesAnterior, cuentasDelMes, decidirEnvio, errorDeOtro, resumirDia, resumirSemana,
  type Cierre, type OperacionOtro, type OtroIngreso,
} from '../src/index.ts'

const FECHA = '2026-12-22'
const otro = (id: string, yape: number, efectivo: number, fecha = FECHA): OtroIngreso => ({ id, fecha, observacion: 'Alquiler', yape, efectivo, version: 1 })
const campos: Cierre[] = CAMPOS.map((campo) => ({ fecha: FECHA, campo, yape: 100, efectivo: 50, version: 1 }))
const operacion = (otroId: string, yape: number, observacion = 'Alquiler'): OperacionOtro => ({
  id: `op-${otroId}`, tipo: 'otro', otroId, fecha: FECHA, valor: { observacion, yape, efectivo: 0 },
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
  const vista = aplicarOtrosPendientes([otro('a', 30, 0), otro('b', 5, 5), otro('c', 0, 0)], [operacion('b', 0), operacion('d', 90)])
  expect(vista.map(({ id, yape }) => [id, yape])).toEqual([['a', 30], ['d', 90]])
})

it('cambiar solo la observación también cuenta como cambio', () => {
  const actual = { version: 1, operacionId: 'x', autorNombre: 'Juan', valor: { observacion: 'Alquiler', yape: 90, efectivo: 0 } }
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
