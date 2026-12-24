import type { LucideIcon } from 'lucide-react'
import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../cn.ts'

interface PropsTarjeta {
  titulo?: string
  explicacion?: string
  Icono?: LucideIcon
  extra?: ReactNode
  className?: string
  children: ReactNode
}

// Tarjeta de vidrio con ícono, título y una línea que dice qué muestra.
export function Tarjeta({ titulo, explicacion, Icono, extra, className, children }: PropsTarjeta) {
  return (
    <section className={cn('vidrio min-w-0 rounded-3xl p-4 sm:p-5', className)}>
      {titulo && (
        <div className="mb-4 flex items-start gap-3">
          {Icono && <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-nota/15 text-nota"><Icono aria-hidden className="size-[18px]" /></span>}
          <div className={cn('min-w-0 flex-1', !explicacion && 'self-center')}>
            <h2 className="font-bold">{titulo}</h2>
            {explicacion && <p className="text-xs leading-snug text-suave">{explicacion}</p>}
          </div>
          {extra}
        </div>
      )}
      {children}
    </section>
  )
}

export type Tono = 'yape' | 'efectivo' | 'bien' | 'atencion' | 'nota' | 'neutro'

const TONOS: Record<Tono, string> = {
  yape: 'bg-yape/18 text-yape',
  efectivo: 'bg-efectivo/18 text-efectivo',
  bien: 'bg-bien/15 text-bien',
  atencion: 'bg-atencion/15 text-atencion',
  nota: 'bg-nota/15 text-nota',
  neutro: 'bg-relieve/8 text-secundario',
}

// Baño de color del mosaico: así se reconoce cada cifra de un vistazo.
const BANOS: Partial<Record<Tono, string>> = {
  yape: 'from-yape/28 dark:from-yape/34',
  efectivo: 'from-efectivo/24 dark:from-efectivo/32',
  atencion: 'from-atencion/20 dark:from-atencion/18',
}

interface PropsIndicador {
  Icono: LucideIcon
  tono: Tono
  nombre: string
  valor: ReactNode
  cambio?: ReactNode // por ejemplo, <Variacion />
  nota?: ReactNode
  enlace?: string
  className?: string
}

// Mosaico con una cifra clave. Si lleva enlace, se puede tocar.
export function Indicador({ Icono, tono, nombre, valor, cambio, nota, enlace, className }: PropsIndicador) {
  const Caja = enlace ? 'a' : 'div'
  return (
    <Caja
      href={enlace}
      className={cn('vidrio relative isolate grid min-w-0 content-start overflow-hidden rounded-3xl px-4 py-3', enlace && 'transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-alta', className)}
    >
      {BANOS[tono] && <span aria-hidden className={cn('absolute inset-0 -z-10 bg-linear-to-br to-transparent', BANOS[tono])} />}
      <span className="mb-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className={cn('grid size-8 shrink-0 place-items-center rounded-xl', TONOS[tono])}><Icono aria-hidden className="size-4" /></span>
        {/* En celulares la cifra baja a su propia línea para no cortarse. */}
        <span className="order-3 w-full truncate text-xl font-bold leading-tight max-[359px]:text-base sm:order-2 sm:w-auto sm:min-w-0 sm:flex-1 sm:text-[22px] xl:text-lg min-[1360px]:text-xl 2xl:text-[22px]">{valor}</span>
        {enlace && <ArrowUpRight aria-hidden className="order-2 ml-auto size-4 shrink-0 text-suave sm:order-3" />}
      </span>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold">{nombre}{cambio}</span>
      {nota && <span className="text-xs leading-snug text-suave">{nota}</span>}
    </Caja>
  )
}

export function Insignia({ tono, children }: { tono: Tono; children: ReactNode }) {
  return (
    <span className={cn('inline-flex min-h-6 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold ring-1 ring-current/30 [&_svg]:size-3', TONOS[tono])}>
      {children}
    </span>
  )
}

export function Avatar({ nombre, className }: { nombre: string; className?: string }) {
  const iniciales = nombre.trim().split(/\s+/).slice(0, 2).map((palabra) => palabra[0] ?? '').join('').toUpperCase()
  return (
    <span aria-hidden className={cn('grid size-10 shrink-0 place-items-center rounded-full bg-nota/18 text-sm font-bold text-nota ring-2 ring-nota/35', className)}>
      {iniciales}
    </span>
  )
}

export function Rotulo({ children }: { children: ReactNode }) {
  return <h2 className="mt-1 text-xs font-semibold uppercase tracking-wider text-suave">{children}</h2>
}

// Dos datos de resumen al pie de un gráfico.
export function PieDeGrafico({ datos }: { datos: readonly { nombre: string; valor: ReactNode }[] }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-relieve/5 px-3 py-2.5">
      {datos.map(({ nombre, valor }) => (
        <div key={nombre}><dt className="text-xs text-suave">{nombre}</dt><dd className="cifra font-bold">{valor}</dd></div>
      ))}
    </dl>
  )
}
