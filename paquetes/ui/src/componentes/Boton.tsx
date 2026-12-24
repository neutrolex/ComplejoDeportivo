import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '../cn.ts'

const estilos = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control font-semibold transition-[background-color,border-color,filter,transform] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55 [&_svg]:size-[18px] [&_svg]:shrink-0',
  {
    variants: {
      variante: {
        principal: 'realce shadow-brillo hover:brightness-110',
        peligro: 'border border-peligro bg-denso text-peligro hover:bg-peligro/10',
        borde: 'border border-control bg-denso text-tinta hover:border-acento',
        fantasma: 'text-secundario hover:bg-relieve/6 hover:text-tinta',
        enlace: 'text-acento hover:bg-relieve/6',
      },
      tamano: { normal: 'min-h-11 px-4', pequeno: 'min-h-10 px-3 text-sm', icono: 'size-10 rounded-xl' },
    },
    defaultVariants: { variante: 'principal', tamano: 'normal' },
  },
)

type Props = ComponentProps<'button'> & VariantProps<typeof estilos>

export function Boton({ className, variante, tamano, type = 'button', ...resto }: Props) {
  return <button type={type} className={cn(estilos({ variante, tamano }), className)} {...resto} />
}
