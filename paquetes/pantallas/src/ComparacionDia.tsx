import { compararDia, diaDeLaSemana, formatearSoles, nombreDelDia, variacion, type Fecha, type Ingreso, type ResumenDelDia } from '@complejo/dominio'
import { Tarjeta, Variacion } from '@complejo/ui'
import { Scale } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'

// Si el día fue bueno o flojo, frente a otros días iguales de la semana.
export function ComparacionDia({ ingresos, resumen, fecha }: { ingresos: readonly Ingreso[]; resumen: ResumenDelDia; fecha: Fecha }) {
  const { semanaPasada, promedio, mejorCampo } = useMemo(() => compararDia(ingresos, fecha), [ingresos, fecha])
  const dia = nombreDelDia(diaDeLaSemana(fecha))
  const plural = dia.endsWith('s') ? dia : `${dia}s`
  // Con campos por cerrar, decir que "bajó" sería engañoso.
  const completo = resumen.campos.every(({ cierre }) => cierre)
  const frenteA = (antes: number | null) => completo && antes !== null && <Variacion porciento={variacion(resumen.totales.total, antes)} />
  const monto = (valor: number | null) => (valor === null ? 'Aún sin datos' : formatearSoles(valor))

  return (
    <Tarjeta titulo="Cómo estuvo el día" explicacion={`Comparado con otros ${plural}.`} Icono={Scale}>
      <dl className="grid gap-2 sm:grid-cols-3 sm:gap-3">
        <Dato nombre={`El ${dia} pasado`} valor={monto(semanaPasada)} extra={frenteA(semanaPasada)} />
        <Dato nombre={`Promedio de los ${plural}`} valor={monto(promedio)} extra={frenteA(promedio)} />
        <Dato nombre="Campo que más dejó" valor={mejorCampo ? `Campo ${mejorCampo.campo}` : 'Aún sin datos'} extra={mejorCampo && <span className="cifra text-sm text-suave">{formatearSoles(mejorCampo.total)}</span>} />
      </dl>
    </Tarjeta>
  )
}

function Dato({ nombre, valor, extra }: { nombre: string; valor: string; extra: ReactNode }) {
  return (
    <div className="rounded-2xl bg-relieve/5 px-3 py-2.5">
      <dt className="text-xs text-suave">{nombre}</dt>
      <dd className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1"><span className="cifra font-bold">{valor}</span>{extra}</dd>
    </div>
  )
}
