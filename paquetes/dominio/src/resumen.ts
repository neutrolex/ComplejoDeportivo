import { CAMPOS, sumarMontos, type Campo, type Cierre, type Totales } from './cierre.ts'
import { primerDiaDelMes, sumarDias, ultimoDiaDelMes, type Fecha } from './fechas.ts'

export interface ResumenDelDia {
  fecha: Fecha
  campos: { campo: Campo; cierre: Cierre | null }[] // null = sin registrar, no S/ 0.00
  totales: Totales
}

export interface ResumenDelMes {
  actual: Totales
  anteriorMismosDias: Totales // para comparar de forma justa
  anteriorCompleto: Totales
}

function totalesEntre(cierres: readonly Cierre[], desde: Fecha, hasta: Fecha): Totales {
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

// Los 7 días que terminan en `hasta`, del más antiguo al más reciente.
export function resumirSemana(
  cierres: readonly Cierre[], hasta: Fecha,
): { fecha: Fecha; totales: Totales }[] {
  return [6, 5, 4, 3, 2, 1, 0].map((atras) => {
    const fecha = sumarDias(hasta, -atras)
    return { fecha, totales: totalesEntre(cierres, fecha, fecha) }
  })
}

export function resumirMes(cierres: readonly Cierre[], hoy: Fecha): ResumenDelMes {
  const inicio = primerDiaDelMes(hoy)
  const finAnterior = sumarDias(inicio, -1)
  const inicioAnterior = primerDiaDelMes(finAnterior)

  // El 31 de marzo se compara con todo febrero. Si el mes actual ya terminó
  // (28 de febrero), se compara con el mes anterior completo.
  const mismoDia = sumarDias(inicioAnterior, Number(hoy.slice(8)) - 1)
  const mesTerminado = hoy === ultimoDiaDelMes(hoy)
  const corte = mesTerminado || mismoDia > finAnterior ? finAnterior : mismoDia

  return {
    actual: totalesEntre(cierres, inicio, hoy),
    anteriorMismosDias: totalesEntre(cierres, inicioAnterior, corte),
    anteriorCompleto: totalesEntre(cierres, inicioAnterior, finAnterior),
  }
}
