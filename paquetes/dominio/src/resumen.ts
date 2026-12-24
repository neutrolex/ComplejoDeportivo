import { CAMPOS, sumarMontos, type Campo, type Cierre, type Totales } from './cierre.ts'
import { lunesDeLaSemana, primerDiaDelMes, sumarDias, type Fecha } from './fechas.ts'

export interface ResumenDelDia {
  fecha: Fecha
  campos: { campo: Campo; cierre: Cierre | null }[] // null = sin registrar, no S/ 0.00
  totales: Totales
}

export function totalesEntre(cierres: readonly Cierre[], desde: Fecha, hasta: Fecha): Totales {
  return sumarMontos(cierres.filter(({ fecha }) => fecha >= desde && fecha <= hasta))
}

export function resumirDia(cierres: readonly Cierre[], fecha: Fecha): ResumenDelDia {
  const delDia = cierres.filter((cierre) => cierre.fecha === fecha)
  return {
    fecha,
    campos: CAMPOS.map((campo) => ({
      campo,
      cierre: delDia.find((cierre) => cierre.campo === campo) ?? null,
    })),
    totales: sumarMontos(delDia),
  }
}

// De lunes a domingo, la semana en la que cae `fecha`.
export function resumirSemana(
  cierres: readonly Cierre[], fecha: Fecha,
): { fecha: Fecha; totales: Totales }[] {
  const lunes = lunesDeLaSemana(fecha)
  return [0, 1, 2, 3, 4, 5, 6].map((dias) => {
    const dia = sumarDias(lunes, dias)
    return { fecha: dia, totales: totalesEntre(cierres, dia, dia) }
  })
}

// Último día que ya tiene cierres: hoy si alguien ya registró, o ayer. El 1 no se retrocede de mes.
export function ultimoDiaConCierre(cierres: readonly Cierre[], hoy: Fecha): Fecha {
  const cerroHoy = cierres.some(({ fecha }) => fecha === hoy)
  return cerroHoy || hoy === primerDiaDelMes(hoy) ? hoy : sumarDias(hoy, -1)
}
