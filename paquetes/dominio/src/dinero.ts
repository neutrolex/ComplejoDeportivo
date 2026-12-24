// El dinero se guarda en céntimos enteros: S/ 12.50 es 1250.
// Así las sumas son exactas (con decimales, 0.1 + 0.2 no da 0.3).
export type Centimos = number

export const MONTO_MAXIMO: Centimos = 9_999_999 // S/ 99,999.99

export function esMontoValido(monto: number): boolean {
  return Number.isInteger(monto) && monto >= 0 && monto <= MONTO_MAXIMO
}

// Convierte lo que escribe una persona en céntimos. Devuelve null si no se entiende.
// Acepta "120", "120.5", "120,50" y "1,234.50".
export function leerMonto(texto: string): Centimos | null {
  const limpio = texto.trim()
  const conMiles = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/
  const simple = /^\d+([.,]\d{1,2})?$/

  let normalizado: string
  if (conMiles.test(limpio)) normalizado = limpio.replaceAll(',', '')
  else if (simple.test(limpio)) normalizado = limpio.replace(',', '.')
  else return null

  const [soles = '0', decimales = ''] = normalizado.split('.')
  const monto = Number(soles) * 100 + Number(decimales.padEnd(2, '0'))
  return esMontoValido(monto) ? monto : null
}

export function formatearSoles(monto: Centimos): string {
  const signo = monto < 0 ? '-' : ''
  const absoluto = Math.abs(monto)
  const soles = String(Math.floor(absoluto / 100)).replace(/\B(?=(\d{3})+$)/g, ',')
  const decimales = String(absoluto % 100).padStart(2, '0')
  return `${signo}S/ ${soles}.${decimales}`
}
