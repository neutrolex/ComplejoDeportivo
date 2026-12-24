import { compararConMesAnterior, conMayuscula, formatearSoles, mesesAtras, nombreDelMes, ultimoDiaConIngresos } from '@complejo/dominio'
import { BarraRepartida, Boton, Cifra, CurvaMes, Leyenda, Tarjeta } from '@complejo/ui'
import { Table2, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSistema } from './Sistema.tsx'

// Todo el mes anterior frente a lo que va de este.
export function TarjetaMes() {
  const { ingresos, hoy } = useSistema()
  const [enTabla, setEnTabla] = useState(false)
  const corte = ultimoDiaConIngresos(ingresos, hoy)
  const { anterior, actual, dias } = useMemo(() => compararConMesAnterior(ingresos, corte), [ingresos, corte])
  const mes = nombreDelMes(corte)
  const mesAnterior = nombreDelMes(mesesAtras(corte, 1))
  const falta = anterior.total - actual.total
  const maximo = Math.max(anterior.total, actual.total, 1)

  return (
    <Tarjeta
      titulo={`${conMayuscula(mes)} frente a ${mesAnterior}`} explicacion={`Todo ${mesAnterior} y lo que va de ${mes}. Pasa por la curva para ver cada día.`} Icono={TrendingUp}
      extra={(
        <Boton variante="enlace" tamano="pequeno" className="-mt-1" aria-pressed={enTabla} onClick={() => setEnTabla(!enTabla)}>
          {enTabla ? <TrendingUp aria-hidden /> : <Table2 aria-hidden />}{enTabla ? 'Ver curva' : 'Ver tabla'}
        </Boton>
      )}
    >
      <p className="mb-4 text-pretty text-secundario">
        {anterior.total === 0
          ? `No hay registros de ${mesAnterior} para comparar.`
          : falta > 0
            ? <>Vas en el <strong className="text-tinta">{Math.floor((actual.total / anterior.total) * 100)} %</strong> de todo {mesAnterior}. Faltan <strong className="cifra text-tinta">{formatearSoles(falta)}</strong> para igualarlo.</>
            : falta === 0
              ? `Ya igualaste todo ${mesAnterior}.`
              : <>Ya pasaste a todo {mesAnterior} por <strong className="cifra text-tinta">{formatearSoles(-falta)}</strong>.</>}
      </p>

      {enTabla ? (
        <div className="max-h-56 overflow-y-auto" tabIndex={0} role="region" aria-label="Lo acumulado cada día">
          <table className="cifra w-full text-right text-[13px] sm:text-sm">
            <thead className="sticky top-0 bg-superficie text-xs text-suave"><tr><th className="py-1.5 pl-2 text-left font-semibold">Hasta el día</th><th className="font-semibold">{conMayuscula(mesAnterior)}</th><th className="pr-2 font-semibold">{conMayuscula(mes)}</th></tr></thead>
            <tbody>
              {dias.map((dia) => (
                <tr key={dia.dia} className="border-t border-borde">
                  <th className="py-1.5 pl-2 text-left font-normal">{dia.dia}</th>
                  <td>{dia.anterior === null ? '–' : formatearSoles(dia.anterior)}</td><td className="pr-2 font-semibold">{dia.actual === null ? '–' : formatearSoles(dia.actual)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <CurvaMes dias={dias} mes={mes} mesAnterior={mesAnterior} />}

      <div className="mt-4 grid gap-3">
        {[
          { nombre: `${conMayuscula(mesAnterior)}, todo el mes`, totales: anterior, linea: 'border-dashed border-suave' },
          { nombre: `${conMayuscula(mes)}, hasta ${corte === hoy ? 'hoy' : 'ayer'}`, totales: actual, linea: 'border-nota' },
        ].map(({ nombre, totales, linea }) => (
          <div key={nombre} className="grid gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm"><span aria-hidden className={`w-5 border-t-[3px] ${linea}`} />{nombre}</span>
              <Cifra monto={totales.total} className="font-bold" />
            </div>
            <BarraRepartida totales={totales} parte={totales.total / maximo} />
          </div>
        ))}
        <Leyenda />
      </div>
    </Tarjeta>
  )
}
