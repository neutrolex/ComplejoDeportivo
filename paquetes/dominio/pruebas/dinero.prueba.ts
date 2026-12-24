import { describe, expect, it } from 'vitest'
import { formatearSoles, formatearSolesCorto, leerMonto } from '../src/index.ts'

describe('leerMonto', () => {
  it.each([
    ['0', 0], ['120', 12000], ['120.5', 12050], ['120,50', 12050], [' 7.05 ', 705],
    ['1,234', 123400], ['1,234.50', 123450], ['19.99', 1999], ['99999.99', 9_999_999],
  ])('entiende "%s"', (texto, esperado) => expect(leerMonto(texto)).toBe(esperado))

  it.each(['', 'abc', '-5', '1.234', '12.', '1,23,4', '100000', '1e3'])(
    'rechaza "%s"', (texto) => expect(leerMonto(texto)).toBeNull(),
  )
})

describe('formatearSoles', () => {
  it.each([
    [0, 'S/ 0.00'], [5, 'S/ 0.05'], [123450, 'S/ 1,234.50'], [123456789, 'S/ 1,234,567.89'], [-150, '-S/ 1.50'],
  ])('muestra %i', (monto, esperado) => expect(formatearSoles(monto)).toBe(esperado))
})

describe('formatearSolesCorto', () => {
  it.each([
    [0, 'S/ 0'], [85000, 'S/ 850'], [99990, 'S/ 1 mil'], [100000, 'S/ 1 mil'], [162600, 'S/ 1.6 mil'], [1_240_000, 'S/ 12.4 mil'],
  ])('%i céntimos → %s', (monto, esperado) => expect(formatearSolesCorto(monto)).toBe(esperado))
})
