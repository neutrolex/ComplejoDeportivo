import { expect, it } from 'vitest'
import {
  deudaTotal, errorDeCierre, resumirDia, resumirSemana, ultimoDiaConIngresos, type Campo, type Cierre,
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

it('la semana va de lunes a domingo, aunque falten cierres o cambie el año', () => {
  const cierres = [cierre('2027-01-02', 1, 100, 50), cierre('2026-12-27', 1, 999, 0), cierre('2027-01-04', 1, 999, 0)]
  const semana = resumirSemana(cierres, '2027-01-02')
  expect(semana).toHaveLength(7)
  expect(semana[0]?.fecha).toBe('2026-12-28')
  expect(semana[6]?.fecha).toBe('2027-01-03')
  expect(semana[5]).toEqual({ fecha: '2027-01-02', totales: { yape: 100, efectivo: 50, total: 150 } })
  expect(semana.filter(({ totales }) => totales.total > 0)).toHaveLength(1)
  expect(resumirSemana([], '2026-12-28')).toEqual(resumirSemana([], '2027-01-03')) // lunes y domingo, misma semana
})

it('antes del cierre de hoy el último día es ayer, sin salirse del mes', () => {
  expect(ultimoDiaConIngresos([cierre('2026-12-22', 1, 1, 0)], '2026-12-23')).toBe('2026-12-22')
  expect(ultimoDiaConIngresos([cierre('2026-12-23', 1, 1, 0)], '2026-12-23')).toBe('2026-12-23')
  expect(ultimoDiaConIngresos([], '2027-01-01')).toBe('2027-01-01')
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
