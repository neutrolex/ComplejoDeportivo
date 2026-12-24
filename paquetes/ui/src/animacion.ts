import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'

gsap.registerPlugin(useGSAP)

export { gsap, useGSAP }

// Quien pidió menos movimiento en su equipo ve el resultado final al instante.
export function duracion(segundos: number): number {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : segundos
}

// La píldora que se desliza hasta la opción activa (menú y selectores).
// El contenedor lleva un hijo [data-pildora] y la opción activa, [data-activo="true"].
export function usePildora<T extends HTMLElement>(activo: string) {
  const contenedor = useRef<T>(null)
  const colocada = useRef(false)

  useLayoutEffect(() => {
    const pildora = contenedor.current?.querySelector<HTMLElement>('[data-pildora]')
    const destino = contenedor.current?.querySelector<HTMLElement>('[data-activo="true"]')
    if (!pildora || !destino) return
    const mover = (segundos: number) => gsap.to(pildora, {
      x: destino.offsetLeft, y: destino.offsetTop, width: destino.offsetWidth, height: destino.offsetHeight,
      duration: segundos, ease: 'power3.out', overwrite: true,
    })
    mover(colocada.current ? duracion(0.35) : 0)
    colocada.current = true

    // Si cambia el tamaño (giro del celular, letra más grande) la píldora se acomoda.
    let primera = true
    const vigia = new ResizeObserver(() => { if (!primera) mover(0); primera = false })
    vigia.observe(destino)
    return () => { vigia.disconnect(); gsap.killTweensOf(pildora) }
  }, [activo])

  return contenedor
}
