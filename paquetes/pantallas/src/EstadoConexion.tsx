import { formatearMomento } from '@complejo/dominio'
import { Boton, cn } from '@complejo/ui'
import { CloudOff, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useSistema } from './Sistema.tsx'

// Dice si hay conexión, cuándo se actualizó y cuántos registros faltan enviar.
export function EstadoConexion({ className }: { className?: string }) {
  const { enLinea, actualizado, pendientes, actualizar } = useSistema()
  const [ocupado, setOcupado] = useState(false)
  const porEnviar = pendientes.filter(({ estado }) => estado === 'en-espera').length
  const momento = actualizado ? formatearMomento(actualizado, new Date()) : null

  return (
    <div className={cn('flex min-w-0 items-center gap-1 text-[13px] leading-snug text-suave', className)}>
      <p className="flex min-w-0 flex-1 items-center gap-2 lg:justify-end">
        {!enLinea && <CloudOff aria-hidden className="size-[18px] shrink-0 text-atencion" />}
        <span>
          {!enLinea && <strong className="text-tinta">Sin conexión. </strong>}
          {momento ? `Actualizado ${momento}` : 'Aún no se han descargado datos.'}
          {porEnviar > 0 && `${momento ? '; ' : ' '}${porEnviar === 1 ? '1 registro espera' : `${porEnviar} registros esperan`} para enviarse`}
        </span>
      </p>
      <Boton
        variante="enlace" tamano="pequeno" disabled={ocupado} title="Actualizar"
        onClick={() => { setOcupado(true); void actualizar().finally(() => setOcupado(false)) }}
      >
        <RefreshCw aria-hidden className={cn(ocupado && 'animate-spin')} /><span className="sr-only sm:not-sr-only">Actualizar</span>
      </Boton>
    </div>
  )
}
