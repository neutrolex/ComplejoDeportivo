import { describe, expect, it } from 'vitest'
import {
  CAMPOS, cierresFaltantes, compararConMesAnterior, cuentasDelMes, estimarCierreDelMes, formatearRango, mesesAtras, sumarDias, variacion,
  type Campo, type Cierre,
} from '../src/index.ts'

const cierre = (fecha: string, campo: Campo, yape: number, efectivo = 0): Cierre => ({ fecha, campo, yape, efectivo, version: 1 })
const diaCompleto = (fecha: string, porCampo: number) => CAMPOS.map((campo) => cierre(fecha, campo, porCampo))

it('la variación dice cuánto subió o bajó, y no inventa si antes no había nada', () => {
  expect(variacion(120, 100)).toBe(20)
  expect(variacion(75, 100)).toBe(-25)
  expect(variacion(50, 0)).toBeNull()
})

describe('compararConMesAnterior', () => {
  it('usa TODO el mes anterior y lo que va de este, acumulado día a día', () => {
    const mes = compararConMesAnterior(
      [cierre('2026-11-01', 1, 100), cierre('2026-11-30', 2, 50, 50), cierre('2026-12-01', 1, 70), cierre('2026-12-03', 1, 30)],
      '2026-12-03',
    )
    expect(mes.anterior.total).toBe(200)
    expect(mes.actual.total).toBe(100)
    expect(mes.dias).toHaveLength(31)
    expect(mes.dias.slice(0, 4)).toEqual([
      { dia: 1, anterior: 100, actual: 70 }, { dia: 2, anterior: 100, actual: 70 },
      { dia: 3, anterior: 100, actual: 100 }, { dia: 4, anterior: 100, actual: null },
    ])
    expect(mes.dias[29]).toEqual({ dia: 30, anterior: 200, actual: null })
    expect(mes.dias[30]).toEqual({ dia: 31, anterior: null, actual: null }) // noviembre no tiene 31
  })

  it('cruza el año', () => {
    const mes = compararConMesAnterior([cierre('2026-12-31', 1, 300), cierre('2027-01-01', 1, 40)], '2027-01-01')
    expect([mes.anterior.total, mes.actual.total]).toEqual([300, 40])
  })
})

describe('cuentasDelMes', () => {
  it('promedia solo los días trabajados y separa por campo', () => {
    const cuentas = cuentasDelMes([...diaCompleto('2026-12-05', 100), ...diaCompleto('2026-12-07', 50), cierre('2026-11-30', 1, 9999)], '2026-12-01', '2026-12-10')
    expect(cuentas.totales.total).toBe(600)
    expect(cuentas.diasTrabajados).toBe(2)
    expect(cuentas.promedioPorDia).toBe(300)
    expect(cuentas.campos[0]).toEqual({ campo: 1, totales: { yape: 150, efectivo: 0, total: 150 }, promedioPorDia: 75 })
    expect(cuentas.mejorDia).toEqual({ fecha: '2026-12-05', total: 400 })
    expect(cuentas.diasDeLaSemana.map(({ dia }) => dia)).toEqual([1, 2, 3, 4, 5, 6, 0])
    expect(cuentas.diasDeLaSemana[5]).toEqual({ dia: 6, promedio: 400, veces: 1 }) // sábado 5
  })

  it('hoy a medias suma al total, pero no baja el promedio', () => {
    const cuentas = cuentasDelMes([...diaCompleto('2026-12-09', 100), cierre('2026-12-10', 1, 20)], '2026-12-10', '2026-12-10')
    expect(cuentas.totales.total).toBe(420)
    expect(cuentas.promedioPorDia).toBe(400)
  })

  it('un mes sin cierres no falla', () => {
    expect(cuentasDelMes([], '2026-12-01', '2026-12-10')).toMatchObject({ promedioPorDia: 0, diasTrabajados: 0, mejorDia: null })
  })
})

describe('estimarCierreDelMes', () => {
  const semanas = (hasta: string, dias: number) => Array.from({ length: dias }, (_, atras) => sumarDias(hasta, -atras))

  it('estima cada día que falta con los mismos días de la semana', () => {
    // Todos los días dejan 400, menos los domingos, que dejan 1000. Quedan 30 (mié) y 31 (jue).
    const cierres = semanas('2026-12-29', 40).flatMap((fecha) => diaCompleto(fecha, new Date(`${fecha}T00:00:00Z`).getUTCDay() === 0 ? 250 : 100))
    const llevado = 29 * 400 + 4 * 600 // domingos 6, 13, 20 y 27
    expect(estimarCierreDelMes(cierres, '2026-12-29')).toBe(llevado + 800)
  })

  it('hoy a medias se estima entero, sin contarlo dos veces', () => {
    const cierres = [...semanas('2026-12-30', 30).flatMap((fecha) => diaCompleto(fecha, 100)), cierre('2026-12-31', 1, 5)]
    expect(estimarCierreDelMes(cierres, '2026-12-31')).toBe(31 * 400)
  })

  it('con menos de una semana de datos no adivina', () => {
    expect(estimarCierreDelMes(semanas('2026-12-06', 6).flatMap((fecha) => diaCompleto(fecha, 100)), '2026-12-06')).toBeNull()
  })
})

it('avisa qué campos faltan, sin contar hoy ni antes del primer cierre', () => {
  const cierres = [...diaCompleto('2026-12-03', 1), cierre('2026-12-04', 1, 1), cierre('2026-12-04', 3, 0)]
  expect(cierresFaltantes(cierres, '2026-12-01', '2026-12-06')).toEqual([
    { fecha: '2026-12-05', campos: [1, 2, 3, 4] }, { fecha: '2026-12-04', campos: [2, 4] },
  ])
  expect(cierresFaltantes([], '2026-12-01', '2026-12-06')).toEqual([])
})

it('fechas: meses atrás y rangos que cruzan de mes o de año', () => {
  expect(mesesAtras('2027-01-31', 1)).toBe('2026-12-01')
  expect(mesesAtras('2026-12-23', 0)).toBe('2026-12-01')
  expect(formatearRango('2026-12-17', '2026-12-23')).toBe('17 – 23 dic')
  expect(formatearRango('2026-12-28', '2027-01-03')).toBe('28 dic – 3 ene')
})
