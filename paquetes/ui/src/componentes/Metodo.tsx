import { Banknote, Smartphone } from 'lucide-react'
import { cn } from '../cn.ts'

export type Metodo = 'yape' | 'efectivo'
export const NOMBRE_METODO: Record<Metodo, string> = { yape: 'Yape', efectivo: 'Efectivo' }

// El ícono y el nombre acompañan siempre al color, para quien no distingue los tonos.
export function IconoMetodo({ metodo, className }: { metodo: Metodo; className?: string }) {
  const Icono = metodo === 'yape' ? Smartphone : Banknote
  return <Icono aria-hidden className={cn('size-4 shrink-0', metodo === 'yape' ? 'text-yape' : 'text-efectivo', className)} />
}

export function Leyenda({ className }: { className?: string }) {
  return (
    <ul className={cn('flex gap-4 text-sm text-suave', className)}>
      {(['yape', 'efectivo'] as const).map((metodo) => (
        <li key={metodo} className="flex items-center gap-1.5">
          <IconoMetodo metodo={metodo} />{NOMBRE_METODO[metodo]}
        </li>
      ))}
    </ul>
  )
}
