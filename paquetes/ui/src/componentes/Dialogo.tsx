import * as Radix from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { duracion, gsap, useGSAP } from '../animacion.ts'

interface Props {
  abierto: boolean
  titulo: string
  detalle?: string
  alCerrar: () => void
  children: ReactNode
}

export function Dialogo({ abierto, titulo, detalle, alCerrar, children }: Props) {
  return (
    <Radix.Root open={abierto} onOpenChange={(sigue) => !sigue && alCerrar()}>
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-40 bg-(--velo-dialogo) backdrop-blur-xs" />
        <Radix.Content
          {...(!detalle && { 'aria-describedby': undefined })}
          className="fixed inset-x-0 bottom-0 z-50 sm:inset-0 sm:m-auto sm:h-fit sm:max-w-lg"
        >
          <Panel>
            <Radix.Title className="pr-10 text-xl font-bold">{titulo}</Radix.Title>
            {detalle && <Radix.Description className="mt-1.5 text-secundario">{detalle}</Radix.Description>}
            <div className="mt-5">{children}</div>
            <Radix.Close className="absolute right-4 top-4 grid size-10 place-items-center rounded-xl border border-borde bg-relieve/5 text-tinta hover:bg-relieve/10">
              <X className="size-5" />
              <span className="sr-only">Cerrar</span>
            </Radix.Close>
          </Panel>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  )
}

function Panel({ children }: { children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    gsap.from(panel.current, { y: 28, autoAlpha: 0, duration: duracion(0.22), ease: 'power2.out' })
  })
  return (
    <div
      ref={panel}
      className="relative max-h-[90dvh] vidrio-dialogo overflow-y-auto rounded-t-[28px] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-tinta sm:rounded-[28px]"
    >
      {children}
    </div>
  )
}
