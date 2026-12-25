import type { Pendiente } from '@complejo/datos'
import { salir } from '@complejo/datos'
import { formatearFechaLarga, formatearSoles, type EstadoActual, type Operacion } from '@complejo/dominio'
import { Boton, Confirmacion, Dialogo, Marca } from '@complejo/ui'
import { CircleCheck, TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { EstadoConexion } from './EstadoConexion.tsx'
import { BarraInferior, BotonSalir, BotonTema, MenuLateral, type Enlace } from './Navegacion.tsx'
import { useRuta } from './ruta.ts'
import { useSistema } from './Sistema.tsx'

export function Marco({ enlaces, children }: { enlaces: readonly Enlace[]; children: ReactNode }) {
  const actual = useRuta().split('/')[0] ?? ''
  const { sesion, avisos, conexion, pendientes } = useSistema()
  const [saliendo, setSaliendo] = useState(false)
  const alSalir = () => setSaliendo(true)

  return (
    <div className="min-h-dvh pt-[env(safe-area-inset-top)] lg:pl-[304px]">
      <div className="ambiente" aria-hidden />
      {/* En el celular, fondo para la hora y la batería. */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-20 h-[env(safe-area-inset-top)] bg-fondo/90" />
      <MenuLateral enlaces={enlaces} actual={actual} nombre={sesion.nombre} rol={sesion.rol === 'admin' ? 'Administrador' : 'Usuario'} alSalir={alSalir} />

      <header className="max-lg:vidrio-menu sticky top-[calc(0.75rem+env(safe-area-inset-top))] z-20 mx-3 flex min-h-14 items-center gap-2 rounded-3xl px-3 lg:static lg:mx-auto lg:min-h-0 lg:max-w-[1480px] lg:px-6 lg:pt-5">
        <Marca className="size-9 lg:hidden" />
        <EstadoConexion className="flex-1" />
        <div className="flex lg:hidden"><BotonTema /><BotonSalir alSalir={alSalir} /></div>
      </header>

      <main className="mx-auto w-full max-w-[1480px] px-3 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8 sm:px-6 lg:pb-10 lg:pt-1">
        <PorResolver />
        {children}
      </main>
      <BarraInferior enlaces={enlaces} actual={actual} />

      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-50 grid justify-items-center gap-2 lg:bottom-6">
        {avisos.map(({ id, texto: mensaje }) => (
          <p key={id} className="vidrio-dialogo flex items-center gap-2.5 rounded-[18px] px-4 py-3">
            <CircleCheck aria-hidden className="size-5 shrink-0 text-bien" />{mensaje}
          </p>
        ))}
      </div>

      <Confirmacion
        abierto={saliendo} titulo="Cerrar sesión" textoConfirmar="Cerrar sesión"
        detalle={pendientes.length > 0
          ? 'Hay registros sin enviar. Quedan guardados aquí y se enviarán cuando vuelvas a entrar con esta cuenta.'
          : 'Tendrás que escribir tu usuario y contraseña para volver a entrar.'}
        alCancelar={() => setSaliendo(false)} alConfirmar={() => void salir(conexion)}
      />
    </div>
  )
}

function texto(valor: EstadoActual['valor'] | Operacion['valor']): string {
  if ('suma' in valor) return `Deuda nueva de ${formatearSoles(valor.suma)}`
  if ('deuda' in valor) return formatearSoles(valor.deuda)
  const montos = `Yape ${formatearSoles(valor.yape)}, efectivo ${formatearSoles(valor.efectivo)}`
  return 'observacion' in valor ? `${valor.observacion}: ${montos}` : montos
}

// Registros que necesitan una decisión: choques y rechazos.
function PorResolver() {
  const { pendientes, academias, resolver } = useSistema()
  const [abierto, setAbierto] = useState<Pendiente | null>(null)
  const lista = pendientes.filter(({ estado }) => estado !== 'en-espera')

  const nombrar = ({ operacion }: Pendiente) => operacion.tipo === 'cierre'
    ? `Campo ${operacion.campo}, ${formatearFechaLarga(operacion.fecha)}`
    : operacion.tipo === 'otro' ? `${operacion.valor.observacion}, ${formatearFechaLarga(operacion.fecha)}`
    : `Deuda de ${academias.find(({ id }) => id === operacion.academiaId)?.nombre ?? 'una academia'}`
  async function elegir(opcion: 'mio' | 'descartar' | 'reintentar') {
    if (abierto) await resolver(abierto.clave, opcion)
    setAbierto(null)
  }

  if (lista.length === 0) return null
  return (
    <>
      <ul className="mb-5 grid gap-2">
        {lista.map((pendiente) => (
          <li key={pendiente.clave} className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-atencion bg-superficie px-4 py-3">
            <TriangleAlert aria-hidden className="size-5 shrink-0 text-atencion" />
            <p className="min-w-0 flex-1">
              <strong>{nombrar(pendiente)}.</strong>{' '}
              {pendiente.estado === 'choque'
                ? `${pendiente.actual?.autorNombre} registró otro monto antes que tú.`
                : 'No se pudo guardar este registro.'}
            </p>
            <Boton tamano="pequeno" onClick={() => setAbierto(pendiente)}>Resolver</Boton>
          </li>
        ))}
      </ul>
      <Dialogo
        abierto={abierto !== null} titulo={abierto ? nombrar(abierto) : ''} alCerrar={() => setAbierto(null)}
        detalle={abierto?.estado === 'choque' ? 'Hay dos montos distintos. Elige cuál queda.' : 'Tu cuenta no tenía permiso o la fecha no era válida.'}
      >
        {abierto?.estado === 'choque' && abierto.actual ? (
          <div className="grid gap-3">
            <Eleccion titulo={`Dejar lo de ${abierto.actual.autorNombre}`} detalle={texto(abierto.actual.valor)} alElegir={() => void elegir('descartar')} />
            <Eleccion titulo="Usar lo mío" detalle={texto(abierto.operacion.valor)} alElegir={() => void elegir('mio')} />
          </div>
        ) : abierto && (
          <div className="grid gap-4">
            <p className="cifra">{texto(abierto.operacion.valor)}</p>
            <div className="flex justify-end gap-2">
              <Boton variante="borde" onClick={() => void elegir('descartar')}>Descartar</Boton>
              <Boton onClick={() => void elegir('reintentar')}>Intentar de nuevo</Boton>
            </div>
          </div>
        )}
      </Dialogo>
    </>
  )
}

function Eleccion({ titulo, detalle, alElegir }: { titulo: string; detalle: string; alElegir: () => void }) {
  return (
    <button type="button" onClick={alElegir} className="rounded-[18px] border border-control bg-denso p-4 text-left hover:border-acento">
      <span className="block font-bold">{titulo}</span><span className="cifra text-secundario">{detalle}</span>
    </button>
  )
}
