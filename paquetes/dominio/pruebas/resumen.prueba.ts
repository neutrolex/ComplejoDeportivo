import { describe, expect, it } from 'vitest'
import {
  deudaTotal, errorDeCierre, resumirDia, resumirMes, resumirSemana, type Campo, type Cierre,
} from '../src/index.ts'

function cierre(fecha: string, campo: Campo, yape: number, efectivo: number): Cierre {
  return { fecha, campo, yape, efectivo, version: 1 }
}

it('separa yape y efectivo, y distingue "sin registrar" de cero', () => {
  const dia = resumirDia(
    [cierre('2026-12-22', 1, 10010, 20020), cierre('2026-12-22', 2, 0, 0), cierre('2026-12-21', 3, 999, 999)],
    '2026-12-22',
  )
  expect(dia.totales).toEqual({ yape: 10010, efectivo: 20020, total: 30030 })
  expect(dia.campos.map(({ cierre: c }) => c?.yape ?? null)).toEqual([10010, 0, null, null])
})

it('la semana trae siempre 7 días en orden, aunque falten cierres', () => {
  const semana = resumirSemana([cierre('2027-01-02', 1, 100, 50), cierre('2026-12-26', 1, 999, 0)], '2027-01-02')
  expect(semana).toHaveLength(7)
  expect(semana[0]?.fecha).toBe('2026-12-27')
  expect(semana[6]).toEqual({ fecha: '2027-01-02', totales: { yape: 100, efectivo: 50, total: 150 } })
  expect(semana.slice(0, 6).every(({ totales }) => totales.total === 0)).toBe(true)
})

describe('resumirMes', () => {
  it('compara los mismos días y cruza el año', () => {
    const mes = resumirMes(
      [cierre('2027-01-10', 1, 500, 0), cierre('2026-12-10', 1, 300, 0), cierre('2026-12-11', 1, 200, 0)],
      '2027-01-10',
    )
    expect(mes.actual.total).toBe(500)
    expect(mes.anteriorMismosDias.total).toBe(300)
    expect(mes.anteriorCompleto.total).toBe(500)
  })

  it('30 de marzo: no se sale de febrero', () => {
    const mes = resumirMes([cierre('2027-02-28', 1, 100, 0), cierre('2027-03-01', 1, 70, 0)], '2027-03-30')
    expect(mes.anteriorMismosDias.total).toBe(100)
    expect(mes.actual.total).toBe(70)
  })

  it('28 de febrero: el mes terminó, se compara con enero completo', () => {
    const mes = resumirMes([cierre('2027-01-31', 1, 100, 0)], '2027-02-28')
    expect(mes.anteriorMismosDias.total).toBe(100)
  })
})

it('valida un cierre antes de guardarlo', () => {
  const base = { fecha: '2026-12-23', campo: 1 as Campo, yape: 100, efectivo: 0 }
  expect(errorDeCierre(base, '2026-12-23')).toBeNull()
  expect(errorDeCierre({ ...base, fecha: '2026-12-24' }, '2026-12-23')).toMatch(/futuro/)
  expect(errorDeCierre({ ...base, campo: 5 as Campo }, '2026-12-23')).toMatch(/campo/)
  expect(errorDeCierre({ ...base, yape: 10.5 }, '2026-12-23')).toMatch(/Yape/)
  expect(errorDeCierre({ ...base, efectivo: -1 }, '2026-12-23')).toMatch(/efectivo/)
})

it('la deuda total ignora academias desactivadas', () => {
  const academia = (id: string, deuda: number, activa: boolean) => ({ id, nombre: id, deuda, activa, version: 1 })
  expect(deudaTotal([academia('a', 1000, true), academia('b', 550, true), academia('c', 9000, false)])).toBe(1550)
})
