import { duracion, gsap, useGSAP } from '@complejo/ui'
import { useRef, type ReactNode } from 'react'

export function Pagina({ titulo, detalle, accion, children }: {
  titulo: string; detalle?: string; accion?: ReactNode; children: ReactNode
}) {
  const pagina = useRef<HTMLDivElement>(null)
  // Cada pantalla entra deslizándose y apareciendo.
  useGSAP(() => {
    gsap.from(pagina.current, { y: 14, opacity: 0, duration: duracion(0.3), ease: 'power3.out', clearProps: 'all' })
  })
  return (
    <div ref={pagina} className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div>
          <h1 className="titular text-[28px] leading-tight">{titulo}</h1>
          {detalle && <p className="mt-1 text-secundario first-letter:uppercase">{detalle}</p>}
        </div>
        {accion && <div className="flex flex-wrap items-center gap-2">{accion}</div>}
      </header>
      {children}
    </div>
  )
}
