import { ChevronDown } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'

interface Props extends ComponentProps<'select'> {
  etiqueta: ReactNode
  ayuda?: ReactNode
}

// Lista para elegir una opción. Usa la del celular, que ya es cómoda para el dedo.
export function Selector({ etiqueta, ayuda, children, ...resto }: Props) {
  const id = useId()
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-secundario">{etiqueta}</label>
      <div className="relative">
        <select
          id={id} aria-describedby={ayuda ? `${id}-nota` : undefined}
          className="h-[46px] w-full appearance-none truncate rounded-control border border-control bg-denso pl-4 pr-11 text-base text-tinta disabled:opacity-55 [&>option]:bg-superficie [&>option]:text-tinta"
          {...resto}
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute inset-y-0 right-4 my-auto size-[18px] text-suave" />
      </div>
      {ayuda && <p id={`${id}-nota`} className="text-sm text-suave">{ayuda}</p>}
    </div>
  )
}
