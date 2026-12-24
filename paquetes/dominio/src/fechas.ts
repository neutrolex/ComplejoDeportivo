// Una fecha de negocio es un texto 'AAAA-MM-DD', sin hora ni zona horaria.
// Este formato se ordena y se compara bien como texto.
export type Fecha = string

// Los campos cierran a medianoche: hasta esta hora se propone el día anterior.
export const HORA_FIN_DE_JORNADA = 5

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre',
]

const relojDeLima = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
})

// Se calcula en UTC para que la zona horaria del equipo nunca mueva el día.
function aUtc(fecha: Fecha): Date {
  return new Date(`${fecha}T00:00:00Z`)
}

function aFecha(utc: Date): Fecha {
  return utc.toISOString().slice(0, 10)
}

export function esFechaValida(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false
  const utc = aUtc(texto)
  return !Number.isNaN(utc.getTime()) && aFecha(utc) === texto
}

export function sumarDias(fecha: Fecha, dias: number): Fecha {
  const utc = aUtc(fecha)
  utc.setUTCDate(utc.getUTCDate() + dias)
  return aFecha(utc)
}

// Día de trabajo al que pertenece un instante: a la 1 a. m. todavía es "ayer".
export function jornadaDe(instante: Date): Fecha {
  const partes = Object.fromEntries(
    relojDeLima.formatToParts(instante).map((parte) => [parte.type, parte.value]),
  )
  const fecha = `${partes.year}-${partes.month}-${partes.day}`
  return Number(partes.hour) < HORA_FIN_DE_JORNADA ? sumarDias(fecha, -1) : fecha
}

export function primerDiaDelMes(fecha: Fecha): Fecha {
  return `${fecha.slice(0, 7)}-01`
}

export function ultimoDiaDelMes(fecha: Fecha): Fecha {
  const [anio = 0, mes = 0] = fecha.split('-').map(Number)
  return aFecha(new Date(Date.UTC(anio, mes, 0)))
}

export function nombreDelMes(fecha: Fecha): string {
  return MESES[aUtc(fecha).getUTCMonth()] ?? ''
}

// Primer día del mes que está `meses` antes (o después, si es negativo).
export function mesesAtras(fecha: Fecha, meses: number): Fecha {
  const [anio = 0, mes = 1] = fecha.split('-').map(Number)
  return aFecha(new Date(Date.UTC(anio, mes - 1 - meses, 1)))
}

// 0 = domingo … 6 = sábado
export function diaDeLaSemana(fecha: Fecha): number {
  return aUtc(fecha).getUTCDay()
}
// La semana del complejo empieza el lunes.
export function lunesDeLaSemana(fecha: Fecha): Fecha {
  return sumarDias(fecha, -((diaDeLaSemana(fecha) + 6) % 7))
}
export function nombreDelDia(numero: number): string {
  return DIAS[numero] ?? ''
}

export function conMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

// "17 – 23 dic" o "28 nov – 4 dic"
export function formatearRango(desde: Fecha, hasta: Fecha): string {
  const parte = (fecha: Fecha) => `${Number(fecha.slice(8))} ${nombreDelMes(fecha).slice(0, 3)}`
  const inicio = desde.slice(0, 7) === hasta.slice(0, 7) ? String(Number(desde.slice(8))) : parte(desde)
  return `${inicio} – ${parte(hasta)}`
}

export function formatearFechaLarga(fecha: Fecha): string {
  const utc = aUtc(fecha)
  return `${DIAS[utc.getUTCDay()]} ${utc.getUTCDate()} de ${nombreDelMes(fecha)}`
}

// "mié 23"
export function formatearFechaCorta(fecha: Fecha): string {
  const utc = aUtc(fecha)
  return `${(DIAS[utc.getUTCDay()] ?? '').slice(0, 3)} ${utc.getUTCDate()}`
}

// "hoy, 10:40 p. m." o "23 dic, 10:40 p. m.", en hora de Lima.
export function formatearMomento(momento: Date, ahora: Date): string {
  const opciones = { timeZone: 'America/Lima' } as const
  const dia = (fecha: Date) => fecha.toLocaleDateString('es-PE', { ...opciones, day: 'numeric', month: 'short', year: 'numeric' })
  const hora = momento.toLocaleTimeString('es-PE', { ...opciones, hour: 'numeric', minute: '2-digit', hour12: true })
  const corto = momento.toLocaleDateString('es-PE', { ...opciones, day: 'numeric', month: 'short' })
  return `${dia(momento) === dia(ahora) ? 'hoy' : corto}, ${hora}`
}
