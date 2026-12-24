import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Boton } from './Boton.tsx'

interface Props {
  texto: string
  anterior: string // qué hace la flecha izquierda, para lectores de pantalla
  siguiente: string
  alAnterior?: () => void // sin función, la flecha se apaga
  alSiguiente?: () => void
}

// Flechas para pasar de una semana, un mes o un día a otro.
export function Paginador({ texto, anterior, siguiente, alAnterior, alSiguiente }: Props) {
  return (
    <div className="flex w-fit items-center rounded-control border border-control bg-denso">
      <Boton variante="enlace" tamano="icono" aria-label={anterior} title={anterior} disabled={!alAnterior} onClick={alAnterior}><ChevronLeft aria-hidden /></Boton>
      <span aria-live="polite" className="cifra min-w-28 px-1 text-center text-sm font-semibold">{texto}</span>
      <Boton variante="enlace" tamano="icono" aria-label={siguiente} title={siguiente} disabled={!alSiguiente} onClick={alSiguiente}><ChevronRight aria-hidden /></Boton>
    </div>
  )
}
