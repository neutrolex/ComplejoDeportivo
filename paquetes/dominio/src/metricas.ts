// Las cuentas que ayudan a los dueños a ver si el negocio sube o baja.
import { CAMPOS, sumarMontos, type Campo, type Cierre, type Totales } from './cierre.ts'
import type { Centimos } from './dinero.ts'
import { diaDeLaSemana, mesesAtras, primerDiaDelMes, sumarDias, ultimoDiaDelMes, type Fecha } from './fechas.ts'
import { esCierre, type Ingreso } from './otros.ts'
import { totalesEntre } from './resumen.ts'

// Cuánto subió (+) o bajó (-) en porcentaje. null si antes no hubo nada con qué comparar.
export function variacion(actual: number, antes: number): number | null {
  return antes > 0 ? Math.round(((actual - antes) / antes) * 100) : null
}

function promediar(total: Centimos, dias: number): Centimos {
  return dias > 0 ? Math.round(total / dias) : 0
}

function totalPorDia(ingresos: readonly Ingreso[]): Map<Fecha, Centimos> {
  const dias = new Map<Fecha, Centimos>()
  for (const { fecha, yape, efectivo } of ingresos) dias.set(fecha, (dias.get(fecha) ?? 0) + yape + efectivo)
  return dias
}

// Mientras falten campos por cerrar hoy, el día no entra en los promedios: los bajaría sin razón.
function sinHoyIncompleto(ingresos: readonly Ingreso[], hoy: Fecha): Ingreso[] {
  const cerradosHoy = ingresos.filter((ingreso) => esCierre(ingreso) && ingreso.fecha === hoy).length
  return ingresos.filter(({ fecha }) => fecha < hoy || (fecha === hoy && cerradosHoy === CAMPOS.length))
}

export interface ComparacionDelDia {
  semanaPasada: Centimos | null // el mismo día de la semana pasada. null = no hay datos
  promedio: Centimos | null // de los mismos días de las 4 semanas anteriores
  mejorCampo: { campo: Campo; total: Centimos } | null
}

// Un miércoles se compara con otros miércoles: un fin de semana siempre deja más.
export function compararDia(ingresos: readonly Ingreso[], fecha: Fecha): ComparacionDelDia {
  const porDia = totalPorDia(ingresos)
  const anteriores = [7, 14, 21, 28].flatMap((dias) => porDia.get(sumarDias(fecha, -dias)) ?? [])
  const campos = ingresos.filter(esCierre).filter((cierre) => cierre.fecha === fecha)
    .map(({ campo, yape, efectivo }) => ({ campo, total: yape + efectivo }))
    .sort((a, b) => b.total - a.total || a.campo - b.campo)
  return {
    semanaPasada: porDia.get(sumarDias(fecha, -7)) ?? null,
    promedio: anteriores.length > 0 ? promediar(anteriores.reduce((a, b) => a + b, 0), anteriores.length) : null,
    mejorCampo: campos[0] && campos[0].total > 0 ? campos[0] : null,
  }
}

export interface ComparacionDeMeses {
  anterior: Totales // el mes anterior completo
  actual: Totales // lo que va de este mes
  // Lo acumulado hasta cada día. null = ese mes no tiene ese día, o todavía no llega.
  dias: { dia: number; anterior: Centimos | null; actual: Centimos | null }[]
}

// Todo el mes anterior frente a lo que va de este, para ver cómo va subiendo.
export function compararConMesAnterior(ingresos: readonly Ingreso[], hasta: Fecha): ComparacionDeMeses {
  const inicio = primerDiaDelMes(hasta)
  const inicioAnterior = mesesAtras(hasta, 1)
  const finAnterior = sumarDias(inicio, -1)
  const porDia = totalPorDia(ingresos)

  const largo = Math.max(Number(finAnterior.slice(8)), Number(ultimoDiaDelMes(hasta).slice(8)))
  let sumaAnterior = 0
  let sumaActual = 0
  const dias = Array.from({ length: largo }, (_, indice) => {
    const fechaAnterior = sumarDias(inicioAnterior, indice)
    const fechaActual = sumarDias(inicio, indice)
    sumaAnterior += fechaAnterior <= finAnterior ? porDia.get(fechaAnterior) ?? 0 : 0
    sumaActual += fechaActual <= hasta ? porDia.get(fechaActual) ?? 0 : 0
    return {
      dia: indice + 1,
      anterior: fechaAnterior <= finAnterior ? sumaAnterior : null,
      actual: fechaActual <= hasta ? sumaActual : null,
    }
  })
  return {
    anterior: totalesEntre(ingresos, inicioAnterior, finAnterior),
    actual: totalesEntre(ingresos, inicio, hasta),
    dias,
  }
}

export interface CuentasDelMes {
  mes: Fecha // el día 1
  totales: Totales
  diasTrabajados: number
  promedioPorDia: Centimos
  campos: { campo: Campo; totales: Totales; promedioPorDia: Centimos }[]
  otros: { totales: Totales; promedioPorDia: Centimos } // lo que no viene de un campo
  diasDeLaSemana: { dia: number; promedio: Centimos; veces: number }[] // de lunes a domingo
  mejorDia: { fecha: Fecha; total: Centimos } | null
}

export function cuentasDelMes(ingresos: readonly Ingreso[], mes: Fecha, hoy: Fecha): CuentasDelMes {
  const inicio = primerDiaDelMes(mes)
  const delMes = ingresos.filter(({ fecha }) => fecha >= inicio && fecha <= ultimoDiaDelMes(mes))
  const cerrados = sinHoyIncompleto(delMes, hoy)
  const porDia = [...totalPorDia(cerrados)]
  const otros = (lista: readonly Ingreso[]) => sumarMontos(lista.filter((ingreso) => !esCierre(ingreso)))
  const suma = (dias: readonly [Fecha, Centimos][]) => dias.reduce((total, [, monto]) => total + monto, 0)
  const mejor = porDia.reduce<[Fecha, Centimos] | null>((mayor, dia) => (!mayor || dia[1] > mayor[1] ? dia : mayor), null)

  return {
    mes: inicio,
    totales: sumarMontos(delMes),
    diasTrabajados: porDia.length,
    promedioPorDia: promediar(suma(porDia), porDia.length),
    campos: CAMPOS.map((campo) => {
      const delCampo = cerrados.filter((ingreso) => esCierre(ingreso) && ingreso.campo === campo)
      return {
        campo,
        totales: sumarMontos(delMes.filter((ingreso) => esCierre(ingreso) && ingreso.campo === campo)),
        promedioPorDia: promediar(sumarMontos(delCampo).total, delCampo.length),
      }
    }),
    otros: { totales: otros(delMes), promedioPorDia: promediar(otros(cerrados).total, porDia.length) },
    diasDeLaSemana: [1, 2, 3, 4, 5, 6, 0].map((dia) => {
      const iguales = porDia.filter(([fecha]) => diaDeLaSemana(fecha) === dia)
      return { dia, promedio: promediar(suma(iguales), iguales.length), veces: iguales.length }
    }),
    mejorDia: mejor && { fecha: mejor[0], total: mejor[1] },
  }
}

const DIAS_PARA_ESTIMAR = 28 // cuatro semanas: cada día de la semana aparece cuatro veces

// Con cuánto cerraría el mes de hoy: lo ya ingresado más lo que suelen dejar los días que faltan
// (un sábado se estima con los últimos sábados). null si hay menos de una semana de datos.
export function estimarCierreDelMes(ingresos: readonly Ingreso[], hoy: Fecha): Centimos | null {
  const cerrados = sinHoyIncompleto(ingresos, hoy)
  const porDia = [...totalPorDia(cerrados.filter(({ fecha }) => fecha > sumarDias(hoy, -DIAS_PARA_ESTIMAR - 1)))]
  if (porDia.length < 7) return null

  const promedio = (dias: readonly [Fecha, Centimos][]) => promediar(dias.reduce((total, [, monto]) => total + monto, 0), dias.length)
  const general = promedio(porDia)
  const hoyCerrado = porDia.some(([fecha]) => fecha === hoy)
  const fin = ultimoDiaDelMes(hoy)

  let estimado = totalesEntre(cerrados, primerDiaDelMes(hoy), hoy).total
  for (let fecha = hoyCerrado ? sumarDias(hoy, 1) : hoy; fecha <= fin; fecha = sumarDias(fecha, 1)) {
    const iguales = porDia.filter(([otra]) => diaDeLaSemana(otra) === diaDeLaSemana(fecha))
    estimado += iguales.length > 0 ? promedio(iguales) : general
  }
  return estimado
}

// Días ya pasados en los que algún campo quedó sin registrar, del más reciente al más antiguo.
// Se cuenta desde el primer cierre que existe: antes de eso no se usaba el sistema.
export function cierresFaltantes(cierres: readonly Cierre[], mes: Fecha, hoy: Fecha): { fecha: Fecha; campos: Campo[] }[] {
  const primero = cierres.reduce<Fecha | null>((menor, { fecha }) => (!menor || fecha < menor ? fecha : menor), null)
  if (!primero) return []
  const inicio = primerDiaDelMes(mes) > primero ? primerDiaDelMes(mes) : primero
  const ayer = sumarDias(hoy, -1)
  const fin = ultimoDiaDelMes(mes) < ayer ? ultimoDiaDelMes(mes) : ayer

  const faltantes: { fecha: Fecha; campos: Campo[] }[] = []
  for (let fecha = fin; fecha >= inicio; fecha = sumarDias(fecha, -1)) {
    const registrados = new Set(cierres.filter((cierre) => cierre.fecha === fecha).map(({ campo }) => campo))
    const campos = CAMPOS.filter((campo) => !registrados.has(campo))
    if (campos.length > 0) faltantes.push({ fecha, campos })
  }
  return faltantes
}
