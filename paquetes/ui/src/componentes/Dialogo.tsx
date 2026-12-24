import * as Radix from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '../cn.ts'

export const Dialogo = Radix.Root
export const TituloDialogo = Radix.Title
export const DescripcionDialogo = Radix.Description

export function ContenidoDialogo({ className, children, ...resto }: ComponentProps<typeof Radix.Content>) {
  return (
    <Radix.Portal>
      <Radix.Overlay className="fixed inset-0 z-50 bg-black/50" />
      <Radix.Content
        className={cn(
          'fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border p-6 shadow-lg',
          'border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100',
          className,
        )}
        {...resto}
      >
        {children}
        <Radix.Close className="absolute right-2 top-2 grid size-10 place-items-center rounded-md text-slate-500 dark:text-slate-400">
          <X className="size-4" />
          <span className="sr-only">Cerrar</span>
        </Radix.Close>
      </Radix.Content>
    </Radix.Portal>
  )
}
