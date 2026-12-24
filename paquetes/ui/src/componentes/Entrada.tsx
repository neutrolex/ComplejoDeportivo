import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { cn } from '../cn.ts'

interface Props extends ComponentProps<'input'> {
  etiqueta: ReactNode
  error?: string | null
  ayuda?: string
  prefijo?: string
}

export function Entrada({ etiqueta, error, ayuda, prefijo, className, type, ...resto }: Props) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const nota = error ?? ayuda
  const esClave = type === 'password'
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-semibold text-secundario">{etiqueta}</label>
      <div className="relative">
        {prefijo && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-suave">
            {prefijo}
          </span>
        )}
        <input
          id={id}
          type={esClave && visible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={nota ? `${id}-nota` : undefined}
          className={cn(
            'h-[46px] w-full rounded-control border border-control bg-denso px-4 text-base text-tinta placeholder:text-suave disabled:opacity-55',
            prefijo && 'pl-11',
            esClave && 'pr-24',
            error && 'border-peligro',
            className,
          )}
          {...resto}
        />
        {esClave && (
          <button
            type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}
            className="absolute inset-y-1 right-1 rounded-[10px] px-3 text-sm font-semibold text-acento hover:bg-relieve/6"
          >
            {visible ? 'Ocultar' : 'Mostrar'}
          </button>
        )}
      </div>
      {nota && <p id={`${id}-nota`} className={cn('text-sm', error ? 'text-peligro' : 'text-suave')}>{nota}</p>}
    </div>
  )
}
