import { describe, expect, it } from 'vitest'
import { esFechaValida, formatearFechaCorta, formatearFechaLarga, formatearMomento, jornadaDe, sumarDias, ultimoDiaDelMes } from '../src/index.ts'

describe('jornadaDe (hora de Lima, UTC-5)', () => {
  it.each([
    ['2026-12-24T04:30:00Z', '2026-12-23', '11:30 p. m.'],
    ['2026-12-24T05:00:00Z', '2026-12-23', 'medianoche'],
    ['2026-12-24T09:59:00Z', '2026-12-23', '4:59 a. m.'],
    ['2026-12-24T10:00:00Z', '2026-12-24', '5:00 a. m.'],
    ['2027-01-01T06:00:00Z', '2026-12-31', '1 a. m. de Año Nuevo'],
  ])('%s pertenece al %s (%s)', (instante, esperada) => {
    expect(jornadaDe(new Date(instante))).toBe(esperada)
  })
})

it('suma días cruzando mes, año y 29 de febrero', () => {
  expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
  expect(sumarDias('2027-01-01', -1)).toBe('2026-12-31')
  expect(sumarDias('2028-02-28', 1)).toBe('2028-02-29')
})

it('conoce el último día del mes', () => {
  expect(ultimoDiaDelMes('2027-02-10')).toBe('2027-02-28')
  expect(ultimoDiaDelMes('2028-02-10')).toBe('2028-02-29')
  expect(ultimoDiaDelMes('2026-12-01')).toBe('2026-12-31')
})

it('valida fechas reales', () => {
  expect(esFechaValida('2026-12-23')).toBe(true)
  expect(esFechaValida('2026-02-30')).toBe(false)
  expect(esFechaValida('2026-13-01')).toBe(false)
  expect(esFechaValida('23/12/2026')).toBe(false)
})

it('escribe la fecha en español', () => {
  expect(formatearFechaLarga('2026-12-23')).toBe('miércoles 23 de diciembre')
  expect(formatearFechaCorta('2026-12-23')).toBe('mié 23')
  const momento = new Date('2026-12-24T03:40:00Z')
  expect(formatearMomento(momento, new Date('2026-12-24T04:00:00Z'))).toMatch(/^hoy, 10:40/)
  expect(formatearMomento(momento, new Date('2026-12-25T04:00:00Z'))).toMatch(/^23 dic/)
})
