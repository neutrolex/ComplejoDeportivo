import {
  errorDeOtro, formatearFechaLarga, formatearMonto, formatearSoles, leerMonto, OBSERVACION_MAXIMA, sumarMontos, type Fecha, type OtroIngreso,
} from '@complejo/dominio'
import { Boton, Cifra, Confirmacion, Dialogo, Entrada, IconoMetodo, NOMBRE_METODO, Tarjeta } from '@complejo/ui'
import { NotebookPen, PencilLine, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { otroPendiente, useSistema } from './Sistema.tsx'

const METODOS = ['yape', 'efectivo'] as const

interface PropsLista {
  otros: readonly OtroIngreso[]
  alEditar?: (otro: OtroIngreso) => void // sin funciones, la lista es solo para leer
  alQuitar?: (otro: OtroIngreso) => void
}

// Lo que entró en un día y no viene de un campo, con su observación.
export function ListaOtros({ otros, alEditar, alQuitar }: PropsLista) {
  const { pendientes } = useSistema()
  if (otros.length === 0) return null
  return (
    <section aria-label="Otros ingresos" className="grid gap-2">
      {!alEditar && (
        <h3 className="flex items-baseline justify-between gap-3 text-sm font-semibold">Otros ingresos<Cifra monto={sumarMontos(otros).total} /></h3>
      )}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {otros.map((otro) => (
          <li key={otro.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-relieve/4 px-3 py-2.5">
            <div className="min-w-0 flex-1 basis-40">
              <p className="wrap-anywhere font-semibold leading-snug">{otro.observacion}</p>
              <p className="cifra flex flex-wrap items-center gap-x-3 text-sm text-suave">
                {METODOS.filter((metodo) => otro[metodo] > 0).map((metodo) => (
                  <span key={metodo} className="flex items-center gap-1.5"><IconoMetodo metodo={metodo} /><span className="sr-only">{NOMBRE_METODO[metodo]} </span>{formatearSoles(otro[metodo])}</span>
                ))}
                {otroPendiente(pendientes, otro.id) && <span>Por enviar</span>}
              </p>
            </div>
            {alEditar && alQuitar && (
              <div className="ml-auto flex">
                <Boton variante="enlace" tamano="icono" aria-label={`Corregir ${otro.observacion}`} title="Corregir" onClick={() => alEditar(otro)}><PencilLine aria-hidden /></Boton>
                <Boton variante="enlace" tamano="icono" className="text-suave hover:text-peligro" aria-label={`Quitar ${otro.observacion}`} title="Quitar" onClick={() => alQuitar(otro)}><Trash2 aria-hidden /></Boton>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function TarjetaOtros({ fecha, otros, bloqueada, className }: {
  fecha: Fecha; otros: readonly OtroIngreso[]; bloqueada: boolean; className?: string
}) {
  const { guardarOtro, avisar } = useSistema()
  const [abierto, setAbierto] = useState<OtroIngreso | null>(null)
  const [porQuitar, setPorQuitar] = useState<OtroIngreso | null>(null)
  const agregar = () => setAbierto({ id: crypto.randomUUID(), fecha, observacion: '', yape: 0, efectivo: 0, version: 0 })

  async function quitar() {
    if (porQuitar) await guardarOtro({ ...porQuitar, yape: 0, efectivo: 0 })
    setPorQuitar(null)
    avisar('Ingreso quitado')
  }

  return (
    <Tarjeta
      className={className} titulo="Otros ingresos" Icono={NotebookPen}
      explicacion="Lo que no viene de un campo: alquileres, pagos de academias y más. También suma al total del día."
    >
      <ListaOtros otros={otros} alEditar={setAbierto} alQuitar={setPorQuitar} />
      <Boton variante="borde" className={otros.length > 0 ? 'mt-4' : ''} disabled={bloqueada} onClick={agregar}><Plus aria-hidden />Agregar otro ingreso</Boton>

      <Dialogo
        abierto={abierto !== null} alCerrar={() => setAbierto(null)} detalle={`Suma al total del ${formatearFechaLarga(fecha)}.`}
        titulo={abierto?.version || otros.some(({ id }) => id === abierto?.id) ? 'Corregir ingreso' : 'Agregar otro ingreso'}
      >
        {abierto && <Formulario key={abierto.id} otro={abierto} alTerminar={() => setAbierto(null)} />}
      </Dialogo>
      <Confirmacion
        abierto={porQuitar !== null} titulo="Quitar ingreso" textoConfirmar="Quitar" peligro
        detalle={porQuitar ? `“${porQuitar.observacion}”, ${formatearSoles(sumarMontos([porQuitar]).total)}, dejará de sumar. Quedará en el historial.` : ''}
        alCancelar={() => setPorQuitar(null)} alConfirmar={() => void quitar()}
      />
    </Tarjeta>
  )
}

function Formulario({ otro, alTerminar }: { otro: OtroIngreso; alTerminar: () => void }) {
  const { hoy, enLinea, guardarOtro, avisar } = useSistema()
  const escribir = (monto: number) => (monto > 0 ? formatearMonto(monto) : '')
  const [observacion, setObservacion] = useState(otro.observacion)
  const [montos, setMontos] = useState({ yape: escribir(otro.yape), efectivo: escribir(otro.efectivo) })
  const [error, setError] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const leidos = { yape: leerMonto(montos.yape || '0'), efectivo: leerMonto(montos.efectivo || '0') }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    if (leidos.yape === null || leidos.efectivo === null) return
    const nuevo = { ...otro, observacion: observacion.trim(), yape: leidos.yape, efectivo: leidos.efectivo }
    const motivo = errorDeOtro(nuevo, hoy)
    setError(motivo)
    if (motivo) return
    setOcupado(true)
    await guardarOtro(nuevo)
    avisar(enLinea ? 'Ingreso guardado' : 'Guardado en este equipo. Se enviará al volver la conexión.')
    alTerminar()
  }

  return (
    <form onSubmit={(evento) => void guardar(evento)} className="grid gap-4">
      <Entrada
        etiqueta="Observación" placeholder="Por ejemplo: alquiler de chalecos" ayuda="Escribe de qué fue el ingreso." autoComplete="off"
        value={observacion} maxLength={OBSERVACION_MAXIMA} required onChange={(e) => { setObservacion(e.target.value); setError(null) }}
      />
      <div className="grid grid-cols-2 items-start gap-3">
        {METODOS.map((metodo) => (
          <Entrada
            key={metodo} etiqueta={<><IconoMetodo metodo={metodo} />{NOMBRE_METODO[metodo]}</>}
            prefijo="S/" inputMode="decimal" placeholder="0.00" autoComplete="off" className="cifra text-lg font-bold placeholder:font-normal"
            value={montos[metodo]} error={leidos[metodo] === null ? 'Escribe un monto como 120 o 120.50.' : null}
            onFocus={(e) => e.target.select()} onChange={(e) => { setMontos({ ...montos, [metodo]: e.target.value }); setError(null) }}
          />
        ))}
      </div>
      {error && <p role="alert" className="text-peligro">{error}</p>}
      <Boton type="submit" className="justify-self-end" disabled={ocupado || leidos.yape === null || leidos.efectivo === null}>Guardar ingreso</Boton>
    </form>
  )
}
