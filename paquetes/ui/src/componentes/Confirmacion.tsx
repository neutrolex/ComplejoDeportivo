import type { ReactNode } from 'react'
import { Boton } from './Boton.tsx'
import { Dialogo } from './Dialogo.tsx'

interface Props {
  abierto: boolean
  titulo: string
  detalle: string
  textoConfirmar: string
  peligro?: boolean
  ocupado?: boolean
  alConfirmar: () => void
  alCancelar: () => void
  children?: ReactNode
}

export function Confirmacion(props: Props) {
  const { abierto, titulo, detalle, textoConfirmar, peligro, ocupado, alConfirmar, alCancelar, children } = props
  return (
    <Dialogo abierto={abierto} titulo={titulo} detalle={detalle} alCerrar={alCancelar}>
      {children}
      <div className="mt-6 flex justify-end gap-2">
        <Boton variante="borde" onClick={alCancelar}>Cancelar</Boton>
        <Boton variante={peligro ? 'peligro' : 'principal'} disabled={ocupado} onClick={alConfirmar}>
          {textoConfirmar}
        </Boton>
      </div>
    </Dialogo>
  )
}
