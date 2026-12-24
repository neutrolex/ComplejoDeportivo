import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '../cn.ts'

const estilos = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variante: {
        principal: 'bg-emerald-700 text-white hover:bg-emerald-800',
        peligro: 'bg-red-600 text-white hover:bg-red-700',
        borde:
          'border border-slate-200 bg-white text-slate-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
        fantasma: 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
      },
      tamano: { normal: 'h-11 px-4', pequeno: 'h-9 px-3', icono: 'size-11' },
    },
    defaultVariants: { variante: 'principal', tamano: 'normal' },
  },
)

type Props = ComponentProps<'button'> & VariantProps<typeof estilos>

export function Boton({ className, variante, tamano, type = 'button', ...resto }: Props) {
  return <button type={type} className={cn(estilos({ variante, tamano }), className)} {...resto} />
}
