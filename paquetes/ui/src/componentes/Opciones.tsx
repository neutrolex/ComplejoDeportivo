import { usePildora } from '../animacion.ts'
import { cn } from '../cn.ts'

interface Props<T extends string> {
  nombre: string
  opciones: readonly { valor: T; texto: string }[]
  valor: T
  alCambiar: (valor: T) => void
}

export function Opciones<T extends string>({ nombre, opciones, valor, alCambiar }: Props<T>) {
  const contenedor = usePildora<HTMLDivElement>(valor)
  return (
    <div ref={contenedor} role="group" aria-label={nombre} className="relative inline-flex w-fit rounded-full border border-filo bg-relieve/7 p-[3px] dark:bg-black/30">
      <span data-pildora aria-hidden className="realce absolute left-0 top-0 rounded-full" />
      {opciones.map((opcion) => (
        <button
          key={opcion.valor}
          type="button"
          aria-pressed={opcion.valor === valor}
          data-activo={opcion.valor === valor}
          onClick={() => alCambiar(opcion.valor)}
          className={cn(
            'relative h-[38px] rounded-full px-4 text-sm font-semibold transition-colors',
            opcion.valor === valor ? 'text-sobre-acento' : 'text-secundario hover:text-tinta',
          )}
        >
          {opcion.texto}
        </button>
      ))}
    </div>
  )
}
