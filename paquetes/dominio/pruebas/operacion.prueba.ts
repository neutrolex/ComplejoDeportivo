import { describe, expect, it } from 'vitest'
import {
  aplicarCierresPendientes, correoInterno, decidirEnvio, esUsuarioValido, normalizarUsuario,
  type EstadoActual, type OperacionCierre,
} from '../src/index.ts'

const operacion: OperacionCierre = {
  id: 'mia', tipo: 'cierre', fecha: '2026-12-23', campo: 1, valor: { yape: 100, efectivo: 50 },
  versionBase: 1, reemplaza: [], autorUid: 'u1', autorNombre: 'Ana',
}
const actual: EstadoActual = {
  version: 1, operacionId: 'otra', autorNombre: 'Juan', valor: { yape: 1, efectivo: 2 },
}

describe('decidirEnvio', () => {
  it('escribe si no existe o si nadie lo cambió', () => {
    expect(decidirEnvio(operacion, null)).toBe('escribir')
    expect(decidirEnvio(operacion, actual)).toBe('escribir')
  })
  it('avisa del choque si otra persona lo cambió', () => {
    expect(decidirEnvio(operacion, { ...actual, version: 2 })).toBe('choque')
    expect(decidirEnvio({ ...operacion, versionBase: 0 }, actual)).toBe('choque')
  })
  it('no hay choque si ambos anotaron lo mismo', () => {
    expect(decidirEnvio(operacion, { ...actual, version: 5, valor: { yape: 100, efectivo: 50 } })).toBe('ya-esta-igual')
  })
  it('no choca con un envío propio anterior', () => {
    expect(decidirEnvio({ ...operacion, reemplaza: ['otra'] }, { ...actual, version: 2 })).toBe('escribir')
  })
})

it('muestra lo pendiente encima de lo descargado', () => {
  const descargado = { fecha: '2026-12-23', campo: 1 as const, yape: 9, efectivo: 9, version: 1 }
  const vista = aplicarCierresPendientes([descargado], [operacion, { ...operacion, campo: 2 }])
  expect(vista.map(({ campo, yape }) => [campo, yape])).toEqual([[1, 100], [2, 100]])
})

it('valida y normaliza nombres de usuario', () => {
  expect(normalizarUsuario('  Juan.Perez ')).toBe('juan.perez')
  expect(correoInterno('Juan')).toBe('juan@complejo.invalid')
  expect(esUsuarioValido('juan.perez')).toBe(true)
  for (const malo of ['ab', '.juan', 'juan perez', 'juan@x', 'ñandu']) expect(esUsuarioValido(malo)).toBe(false)
})
