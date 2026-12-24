import { formatearMonto, type Campo, type Montos } from '@complejo/dominio'
import { Clock } from 'lucide-react'
import { useId, useRef } from 'react'
import { duracion, gsap, useGSAP } from '../animacion.ts'
import { cn } from '../cn.ts'
import { IconoMetodo, NOMBRE_METODO } from './Metodo.tsx'

export interface CampoEnPlano {
  campo: Campo
  montos: Montos | null // null = sin registrar
  enEspera?: boolean
}
interface Props {
  campos: readonly CampoEnPlano[]
  seleccionado?: Campo
  alElegir?: (campo: Campo) => void
}

// Los campos vistos desde arriba, como están en el local: el 1 a la derecha.
// Para ponerlos de izquierda a derecha, cambia "flex-row-reverse" por "flex-row".
export function PlanoCampos({ campos, seleccionado, alElegir }: Props) {
  return (
    <ul className="flex flex-row-reverse justify-end gap-2.5 sm:gap-6">
      {campos.map((dato) => {
        const contenido = <CampoDibujado {...dato} elegido={dato.campo === seleccionado} />
        return (
          <li key={dato.campo} className="min-w-0 max-w-44 flex-1">
            {alElegir ? (
              <button
                type="button"
                aria-pressed={dato.campo === seleccionado}
                onClick={() => alElegir(dato.campo)}
                className="block w-full rounded-lg text-left"
              >
                {contenido}
              </button>
            ) : contenido}
          </li>
        )
      })}
    </ul>
  )
}

const ANCHO = 100
const ALTO = 150
const RADIO = 19

function CampoDibujado({ campo, montos, enEspera, elegido }: CampoEnPlano & { elegido: boolean }) {
  const recorte = useId()
  const dibujo = useRef<SVGSVGElement>(null)
  const total = montos ? montos.yape + montos.efectivo : 0
  const parteYape = montos && total > 0 ? montos.yape / total : 0.5
  const division = ALTO * (1 - parteYape)

  // La línea de medio campo se mueve hasta mostrar cuánto fue Yape y cuánto efectivo.
  useGSAP(() => {
    const opciones = { duration: duracion(0.8), ease: 'power3.inOut', delay: duracion((campo - 1) * 0.07) }
    gsap.to('[data-yape]', { attr: { y: division, height: ALTO - division }, ...opciones })
    gsap.to('[data-linea]', { attr: { y1: division, y2: division }, ...opciones })
    const centro = Math.min(Math.max(division, RADIO + 4), ALTO - RADIO - 4)
    gsap.to('[data-circulo]', { attr: { cy: centro }, ...opciones })
    gsap.to('[data-numero]', { attr: { y: centro }, ...opciones })
  }, { dependencies: [division], scope: dibujo })

  const conColor = total > 0
  const lineas = conColor ? 'stroke-white/85' : 'stroke-suave/55'
  return (
    <div className="grid gap-2.5">
      <svg
        ref={dibujo}
        viewBox={`-2 -2 ${ANCHO + 4} ${ALTO + 4}`}
        aria-hidden
        className={cn('w-full rounded-lg transition-[outline-color]', elegido && 'outline-[3px] outline-offset-3 outline-acento')}
      >
        <clipPath id={recorte}><rect width={ANCHO} height={ALTO} rx="5" /></clipPath>
        <g clipPath={`url(#${recorte})`} fill="none" strokeWidth="1.6">
          <rect width={ANCHO} height={ALTO} className={conColor ? 'fill-efectivo' : montos ? 'fill-relieve/10' : 'fill-relieve/4'} />
          <rect data-yape width={ANCHO} y={ALTO / 2} height={ALTO / 2} className={conColor ? 'fill-yape' : 'fill-transparent'} />
          <g className={lineas}>
            <path d="M27 0V20H73V0M40 0V8H60V0M27 150V130H73V150M40 150V142H60V150" />
            <line data-linea x1="0" x2={ANCHO} y1={ALTO / 2} y2={ALTO / 2} strokeWidth="2.4" />
          </g>
          <circle data-circulo cx={ANCHO / 2} cy={ALTO / 2} r={RADIO} className={cn('fill-superficie', lineas)} strokeWidth="2.4" />
        </g>
        <rect
          width={ANCHO} height={ALTO} rx="5" fill="none" strokeWidth="1.6"
          strokeDasharray={montos ? undefined : '5 4'}
          className={conColor ? 'stroke-transparent' : 'stroke-suave/55'}
        />
        <text
          data-numero x={ANCHO / 2} y={ALTO / 2} dy="0.36em" textAnchor="middle"
          className="titular fill-tinta" fontSize="24"
        >
          {campo}
        </text>
      </svg>

      <div>
        <p className="sr-only">Campo {campo}</p>
        {montos ? (
          <dl className="cifra grid gap-0.5 text-[13px] sm:text-[15px]">
            <div className="font-bold"><dt className="sr-only">Total</dt><dd>{formatearMonto(total)}</dd></div>
            {(['yape', 'efectivo'] as const).map((metodo) => (
              <div key={metodo} className="flex items-center gap-1 sm:gap-2">
                <dt><IconoMetodo metodo={metodo} className="size-3.5 sm:size-4" /><span className="sr-only">{NOMBRE_METODO[metodo]}</span></dt>
                <dd>{formatearMonto(montos[metodo])}</dd>
              </div>
            ))}
          </dl>
        ) : <p className="text-[13px] leading-tight text-suave sm:text-[15px]">Sin registrar</p>}
        {enEspera && (
          <p className="mt-1 flex items-center gap-1 text-xs text-suave"><Clock aria-hidden className="size-3.5 shrink-0" />Por enviar</p>
        )}
      </div>
    </div>
  )
}
