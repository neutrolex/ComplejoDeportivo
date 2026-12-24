import { Boton } from './Boton.tsx'
import { ContenidoDialogo, DescripcionDialogo, Dialogo, TituloDialogo } from './Dialogo.tsx'

interface Props {
  abierto: boolean
  titulo: string
  detalle: string
  textoConfirmar: string
  peligro?: boolean
  ocupado?: boolean
  alConfirmar: () => void
  alCancelar: () => void
}

export function Confirmacion(props: Props) {
  const { abierto, titulo, detalle, textoConfirmar, peligro, ocupado, alConfirmar, alCancelar } = props
  return (
    <Dialogo open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCancelar()}>
      <ContenidoDialogo className="max-w-sm">
        <TituloDialogo className="pr-8 text-lg font-semibold">{titulo}</TituloDialogo>
        <DescripcionDialogo className="text-sm text-slate-600 dark:text-slate-400">{detalle}</DescripcionDialogo>
        <div className="flex justify-end gap-2">
          <Boton variante="borde" onClick={alCancelar}>Cancelar</Boton>
          <Boton variante={peligro ? 'peligro' : 'principal'} disabled={ocupado} onClick={alConfirmar}>
            {textoConfirmar}
          </Boton>
        </div>
      </ContenidoDialogo>
    </Dialogo>
  )
}
