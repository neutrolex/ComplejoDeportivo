import { formatearSoles, type Totales } from '@complejo/dominio'
import { useRef } from 'react'
import { duracion, gsap, useGSAP } from '../animacion.ts'
import { IconoMetodo, NOMBRE_METODO } from './Metodo.tsx'

const RADIO = 58
const VUELTA = 2 * Math.PI * RADIO
const HUECO = 4

// Qué parte entró por Yape y qué parte en efectivo.
export function Anillo({ totales }: { totales: Totales }) {
  const dibujo = useRef<SVGSVGElement>(null)
  const { yape, efectivo, total } = totales
  const parteYape = total > 0 ? yape / total : 0
  const porciento = Math.round(parteYape * 100)
  const separacion = yape > 0 && efectivo > 0 ? HUECO : 0
  const partes = { yape: parteYape * VUELTA, efectivo: total > 0 ? VUELTA - parteYape * VUELTA : 0 }

  useGSAP(() => {
    const opciones = { duration: duracion(0.8), ease: 'power3.out' }
    const trazo = (largo: number) => `${Math.max(0, largo - separacion)} ${VUELTA}`
    gsap.to('[data-yape]', { attr: { 'stroke-dasharray': trazo(partes.yape), 'stroke-dashoffset': -separacion / 2 }, ...opciones })
    gsap.to('[data-efectivo]', { attr: { 'stroke-dasharray': trazo(partes.efectivo), 'stroke-dashoffset': -(partes.yape + separacion / 2) }, ...opciones })
  }, { dependencies: [yape, efectivo], scope: dibujo })

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
      <div className="relative size-[132px] shrink-0">
        <svg ref={dibujo} viewBox="0 0 132 132" aria-hidden className="-rotate-90" fill="none" strokeWidth="16">
          <circle cx="66" cy="66" r={RADIO} className="stroke-relieve/10" />
          <circle data-yape cx="66" cy="66" r={RADIO} className="stroke-yape" strokeDasharray={`0 ${VUELTA}`} strokeDashoffset="0" />
          <circle data-efectivo cx="66" cy="66" r={RADIO} className="stroke-efectivo" strokeDasharray={`0 ${VUELTA}`} strokeDashoffset="0" />
        </svg>
        <p className="absolute inset-0 grid place-content-center text-center">
          {total > 0
            ? <><span className="cifra text-xl font-bold leading-tight">{porciento} %</span><span className="text-xs text-suave">por Yape</span></>
            : <span className="text-xs text-suave">Sin cierres</span>}
        </p>
      </div>
      <dl className="min-w-44 flex-1">
        {(['yape', 'efectivo'] as const).map((metodo) => (
          <div key={metodo} className="flex min-h-10 items-center gap-2.5 px-1.5">
            <dt className="flex flex-1 items-center gap-2 text-sm font-semibold"><IconoMetodo metodo={metodo} />{NOMBRE_METODO[metodo]}</dt>
            <dd className="cifra text-sm font-bold">{formatearSoles(totales[metodo])}</dd>
          </div>
        ))}
        <div className="flex min-h-10 items-center border-t border-borde px-1.5">
          <dt className="flex-1 text-sm text-secundario">Todo junto</dt><dd className="cifra text-sm font-bold">{formatearSoles(total)}</dd>
        </div>
      </dl>
    </div>
  )
}
