import { formatearSoles, formatearSolesCorto, type Totales } from '@complejo/dominio'
import { useRef, useState } from 'react'
import { duracion, gsap, useGSAP } from '../animacion.ts'
import { cn } from '../cn.ts'
import { IconoMetodo } from './Metodo.tsx'

export interface Barra {
  clave: string
  nombre: string // debajo de la barra: "Sáb"
  detalle: string // más abajo: "19"
  descripcion: string // completo, para quien usa lector de pantalla
  totales: Totales
  porVenir?: boolean // todavía no llega: no se puede abrir
}
interface Props {
  barras: readonly Barra[]
  resaltada?: string
  alElegir: (clave: string) => void
}

// Barras de Yape y efectivo, una por día o por mes. Al tocar una se abre su detalle.
export function Barras({ barras, resaltada, alElegir }: Props) {
  const grafico = useRef<HTMLUListElement>(null)
  const [activa, setActiva] = useState<string | null>(null)
  const maximo = Math.max(...barras.map(({ totales }) => totales.total), 1)
  const ultima = barras.length - 1

  useGSAP(() => {
    gsap.from('[data-barra]', { scaleY: 0, transformOrigin: 'bottom', duration: duracion(0.6), ease: 'power3.out', stagger: duracion(0.05) })
  }, { scope: grafico, dependencies: [barras[0]?.clave], revertOnUpdate: true })

  return (
    <ul ref={grafico} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${barras.length}, minmax(0, 1fr))` }}>
      {barras.map(({ clave, nombre, detalle, descripcion, totales, porVenir }, indice) => {
        const destacada = clave === resaltada
        return (
          <li key={clave} className="relative min-w-0" onPointerEnter={() => setActiva(clave)} onPointerLeave={() => setActiva(null)}>
            <button
              type="button" disabled={porVenir}
              aria-label={porVenir ? `${descripcion}: todavía no llega` : `${descripcion}: ${formatearSoles(totales.total)}. Yape ${formatearSoles(totales.yape)}, efectivo ${formatearSoles(totales.efectivo)}`}
              onFocus={() => setActiva(clave)} onBlur={() => setActiva(null)} onClick={() => alElegir(clave)}
              className="grid w-full grid-cols-[minmax(0,1fr)] justify-items-center rounded-lg text-xs enabled:hover:bg-relieve/6 disabled:opacity-55"
            >
              <span className={cn('cifra mb-1 h-4 whitespace-nowrap text-[11px]', destacada ? 'font-bold' : 'text-suave', !destacada && 'max-sm:invisible', indice === ultima && 'max-sm:justify-self-end')}>
                {totales.total > 0 && formatearSolesCorto(totales.total)}
              </span>
              <span className="flex h-40 xl:h-60 w-full max-w-8 items-end border-b border-borde">
                {totales.total > 0 && (
                  <span
                    data-barra
                    className={cn('flex w-full flex-col gap-0.5 overflow-hidden rounded-t transition-opacity', activa && activa !== clave && 'opacity-45')}
                    style={{ height: `${Math.max(3, (totales.total / maximo) * 100)}%` }}
                  >
                    {totales.efectivo > 0 && <span className="bg-efectivo" style={{ flexGrow: totales.efectivo }} />}
                    {totales.yape > 0 && <span className="bg-yape" style={{ flexGrow: totales.yape }} />}
                  </span>
                )}
              </span>
              <span className={cn('mt-1.5', destacada ? 'font-bold' : 'font-semibold text-secundario')}>{nombre}</span>
              <span className="cifra pb-1 text-[11px] text-suave">{detalle}</span>
            </button>
            {activa === clave && !porVenir && (
              <div
                role="tooltip"
                className={cn(
                  'cifra pointer-events-none absolute bottom-full z-10 mb-1 grid w-max gap-0.5 rounded-xl border border-borde bg-superficie px-3 py-2 text-xs text-secundario shadow-lg',
                  indice < 2 ? 'left-0' : indice > ultima - 2 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                )}
              >
                <strong className="text-sm text-tinta">{formatearSoles(totales.total)}</strong>
                <span className="flex items-center gap-1.5"><IconoMetodo metodo="yape" />{formatearSoles(totales.yape)}</span>
                <span className="flex items-center gap-1.5"><IconoMetodo metodo="efectivo" />{formatearSoles(totales.efectivo)}</span>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function TablaBarras({ barras, titulo, alElegir }: { barras: readonly Barra[]; titulo: string; alElegir: (clave: string) => void }) {
  return (
    <table className="cifra w-full text-right text-[13px] sm:text-sm">
      <thead className="text-xs text-suave">
        <tr><th className="py-1.5 text-left font-semibold">{titulo}</th><th className="font-semibold">Yape</th><th className="font-semibold">Efectivo</th><th className="font-semibold">Total</th></tr>
      </thead>
      <tbody>
        {barras.map(({ clave, nombre, detalle, totales, porVenir }) => (
          <tr key={clave} className="border-t border-borde">
            <th className="text-left font-normal"><button type="button" disabled={porVenir} onClick={() => alElegir(clave)} className="py-1.5 font-semibold text-acento enabled:hover:underline disabled:text-suave">{nombre} {detalle}</button></th>
            <td>{formatearSoles(totales.yape)}</td><td>{formatearSoles(totales.efectivo)}</td><td className="font-semibold">{formatearSoles(totales.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// Una barra horizontal repartida entre Yape y efectivo. `parte` va de 0 a 1.
export function BarraRepartida({ totales, parte }: { totales: Totales; parte: number }) {
  return (
    <div className="h-3 overflow-hidden rounded-full bg-relieve/10">
      {totales.total > 0 && (
        <div className="flex h-full gap-0.5 overflow-hidden rounded-full transition-[width] duration-500" style={{ width: `${parte * 100}%` }}>
          {totales.yape > 0 && <div className="bg-yape" style={{ flexGrow: totales.yape }} />}
          {totales.efectivo > 0 && <div className="bg-efectivo" style={{ flexGrow: totales.efectivo }} />}
        </div>
      )}
    </div>
  )
}
