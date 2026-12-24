import { formatearSoles, type Centimos } from '@complejo/dominio'
import { useRef } from 'react'
import { duracion, gsap, useGSAP } from '../animacion.ts'
import { cn } from '../cn.ts'

// Un monto que cuenta hasta su nuevo valor cuando cambia.
export function Cifra({ monto, className }: { monto: Centimos; className?: string }) {
  const texto = useRef<HTMLSpanElement>(null)
  const anterior = useRef(0)

  useGSAP(() => {
    const cuenta = { valor: anterior.current }
    anterior.current = monto
    gsap.to(cuenta, {
      valor: monto,
      duration: duracion(0.7),
      ease: 'power3.out',
      onUpdate: () => {
        if (texto.current) texto.current.textContent = formatearSoles(Math.round(cuenta.valor))
      },
    })
  }, [monto])

  return <span ref={texto} className={cn('cifra', className)}>{formatearSoles(monto)}</span>
}
