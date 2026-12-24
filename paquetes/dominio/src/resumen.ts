import { CAMPOS, sumarMontos, type Campo, type Cierre, type Totales } from './cierre.ts'
import { esCierre, type Ingreso, type OtroIngreso } from './otros.ts'
import { lunesDeLaSemana, primerDiaDelMes, sumarDias, type Fecha } from './fechas.ts'

export interface ResumenDelDia {
  fecha: Fecha
  campos: { campo: Campo; cierre: Cierre | null }[] // null = sin registrar, no S/ 0.00
  otros: OtroIngreso[]
  totales: Totales // campos y otros ingresos, juntos
}

export function totalesEntre(ingresos: readonly Ingreso[], desde: Fecha, hasta: Fecha): Totales {
  return sumarMontos(ingresos.filter(({ fecha }) => fecha >= desde && fecha <= hasta))
}

export function resumirDia(ingresos: readonly Ingreso[], fecha: Fecha): ResumenDelDia {
  const delDia = ingresos.filter((ingreso) => ingreso.fecha === fecha)
  const cierres = delDia.filter(esCierre)
  return {
    fecha,
    campos: CAMPOS.map((campo) => ({
      campo,
      cierre: cierres.find((cierre) => cierre.campo === campo) ?? null,
    })),
    otros: delDia.filter((ingreso): ingreso is OtroIngreso => !esCierre(ingreso)),
    totales: sumarMontos(delDia),
  }
}

// De lunes a domingo, la semana en la que cae `fecha`.
export function resumirSemana(
  ingresos: readonly Ingreso[], fecha: Fecha,
): { fecha: Fecha; totales: Totales }[] {
  const lunes = lunesDeLaSemana(fecha)
  return [0, 1, 2, 3, 4, 5, 6].map((dias) => {
    const dia = sumarDias(lunes, dias)
    return { fecha: dia, totales: totalesEntre(ingresos, dia, dia) }
  })
}

// Último día que ya tiene ingresos: hoy si alguien ya registró, o ayer. El 1 no se retrocede de mes.
export function ultimoDiaConIngresos(ingresos: readonly Ingreso[], hoy: Fecha): Fecha {
  const hayHoy = ingresos.some(({ fecha }) => fecha === hoy)
  return hayHoy || hoy === primerDiaDelMes(hoy) ? hoy : sumarDias(hoy, -1)
}
