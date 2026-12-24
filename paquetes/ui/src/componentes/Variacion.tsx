import { ArrowDown, ArrowUp, Equal } from 'lucide-react'
import { cn } from '../cn.ts'

// "▲ 12 %" o "▼ 5 %". La flecha y el texto acompañan al color.
export function Variacion({ porciento, className }: { porciento: number | null; className?: string }) {
  if (porciento === null) return null
  const Icono = porciento > 0 ? ArrowUp : porciento < 0 ? ArrowDown : Equal
  return (
    <span className={cn(
      'cifra inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold',
      porciento > 0 ? 'bg-bien/15 text-bien' : porciento < 0 ? 'bg-peligro/15 text-peligro' : 'bg-relieve/8 text-secundario', className,
    )}>
      <Icono aria-hidden className="size-3" /><span className="sr-only">{porciento > 0 ? 'Subió' : porciento < 0 ? 'Bajó' : 'Igual'} </span>{Math.abs(porciento)} %
    </span>
  )
}
