import { conMayuscula, formatearSoles, formatearSolesCorto, type ComparacionDeMeses } from '@complejo/dominio'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { duracion, gsap, useGSAP } from '../animacion.ts'
import { cn } from '../cn.ts'

interface Props { dias: ComparacionDeMeses['dias']; mes: string; mesAnterior: string }

// Marcas redondas (1, 2 o 5 seguidos de ceros) que cubren el monto más alto.
function marcasDelEje(maximo: number): number[] {
  const soles = Math.max(maximo / 100, 10)
  const magnitud = 10 ** Math.floor(Math.log10(soles / 3))
  const paso = [1, 2, 5, 10].map((n) => n * magnitud).find((n) => soles / n <= 4) ?? magnitud * 10
  return Array.from({ length: Math.ceil(soles / paso) + 1 }, (_, i) => i * paso * 100)
}

// Lo que se va juntando día a día: el mes anterior entero (línea cortada) y lo que va de este (celeste).
export function CurvaMes({ dias, mes, mesAnterior }: Props) {
  const grafico = useRef<HTMLDivElement>(null)
  const [elegido, setElegido] = useState<number | null>(null)
  const marcas = marcasDelEje(Math.max(...dias.map(({ anterior, actual }) => Math.max(anterior ?? 0, actual ?? 0))))
  const tope = marcas.at(-1) ?? 1
  const x = (indice: number) => (indice / (dias.length - 1)) * 100
  const y = (monto: number) => 100 - (monto / tope) * 100
  const trazo = (serie: 'anterior' | 'actual') => dias
    .flatMap((dia, indice) => { const monto = dia[serie]; return monto === null ? [] : [`${x(indice)},${y(monto)}`] }).join(' L')
  const ultimo = dias.findLastIndex(({ actual }) => actual !== null)
  const punto = dias[elegido ?? ultimo]

  useGSAP(() => {
    gsap.from('[data-curva]', { clipPath: 'inset(0 100% 0 0)', duration: duracion(1), ease: 'power2.inOut', clearProps: 'clipPath' })
  }, { scope: grafico, dependencies: [mes], revertOnUpdate: true })

  function seguir(evento: PointerEvent<HTMLDivElement>) {
    const caja = evento.currentTarget.getBoundingClientRect()
    const parte = (evento.clientX - caja.left) / caja.width
    setElegido(Math.min(Math.max(Math.round(parte * (dias.length - 1)), 0), dias.length - 1))
  }
  function conTeclado(evento: KeyboardEvent) {
    const paso = { ArrowLeft: -1, ArrowRight: 1 }[evento.key]
    if (!paso) return
    evento.preventDefault()
    setElegido((actual) => Math.min(Math.max((actual ?? ultimo) + paso, 0), dias.length - 1))
  }

  const indice = elegido ?? ultimo
  return (
    <div ref={grafico} className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-y-2 text-[11px] text-suave">
      <div aria-hidden className="relative h-48">
        {marcas.map((marca) => (
          <span key={marca} className="cifra absolute right-2 translate-y-1/2" style={{ bottom: `${(marca / tope) * 100}%` }}>{formatearSolesCorto(marca).replace('S/ ', '')}</span>
        ))}
      </div>
      <div
        role="slider" tabIndex={0} aria-label={`Comparar ${mes} con ${mesAnterior} día por día`}
        aria-valuemin={1} aria-valuemax={dias.length} aria-valuenow={indice + 1}
        aria-valuetext={punto && `Hasta el día ${punto.dia}: ${mesAnterior} ${punto.anterior === null ? 'sin ese día' : formatearSoles(punto.anterior)}, ${mes} ${punto.actual === null ? 'todavía no llega' : formatearSoles(punto.actual)}`}
        onPointerMove={seguir} onPointerDown={seguir} onPointerLeave={() => setElegido(null)} onKeyDown={conTeclado} onBlur={() => setElegido(null)}
        className="relative h-48 cursor-crosshair touch-pan-y rounded"
      >
        {marcas.map((marca) => <span key={marca} aria-hidden className="absolute inset-x-0 border-t border-borde/60" style={{ bottom: `${(marca / tope) * 100}%` }} />)}
        <svg data-curva viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible" fill="none">
          {ultimo >= 0 && <path d={`M${trazo('actual')} L${x(ultimo)},100 L0,100 Z`} className="fill-nota/15" />}
          <path d={`M${trazo('anterior')}`} vectorEffect="non-scaling-stroke" className="stroke-suave" strokeWidth="2" strokeDasharray="6 4" />
          {ultimo >= 0 && <path d={`M${trazo('actual')}`} vectorEffect="non-scaling-stroke" className="stroke-nota" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
        </svg>
        {elegido !== null && <span aria-hidden className="absolute inset-y-0 border-l border-control" style={{ left: `${x(elegido)}%` }} />}
        {punto && (['anterior', 'actual'] as const).map((serie) => {
          const monto = punto[serie]
          return monto !== null && (elegido !== null || serie === 'actual') && (
            <span
              key={serie} aria-hidden style={{ left: `${x(indice)}%`, top: `${y(monto)}%` }}
              className={cn('absolute size-3 -translate-1/2 rounded-full ring-2 ring-superficie', serie === 'actual' ? 'bg-nota' : 'bg-suave')}
            />
          )
        })}
        {elegido !== null && punto && (
          <div
            role="tooltip"
            className={cn('cifra pointer-events-none absolute top-1 z-10 grid w-max gap-0.5 rounded-xl border border-borde bg-superficie px-3 py-2 text-xs text-secundario shadow-lg', elegido > dias.length / 2 ? '-translate-x-[calc(100%+12px)]' : 'translate-x-3')}
            style={{ left: `${x(elegido)}%` }}
          >
            <strong className="text-sm text-tinta">Hasta el día {punto.dia}</strong>
            <span>{conMayuscula(mesAnterior)}: <b className="text-tinta">{punto.anterior === null ? 'no tuvo este día' : formatearSoles(punto.anterior)}</b></span>
            <span>{conMayuscula(mes)}: <b className="text-tinta">{punto.actual === null ? 'todavía no llega' : formatearSoles(punto.actual)}</b></span>
          </div>
        )}
      </div>
      <span />
      <div aria-hidden className="relative h-4">
        {[1, 5, 10, 15, 20, 25, dias.length].map((dia) => (
          <span key={dia} className="cifra absolute -translate-x-1/2" style={{ left: `${x(dia - 1)}%` }}>{dia}</span>
        ))}
      </div>
    </div>
  )
}
