import { formatearFechaLarga, formatearMomento, formatearSoles, mesesAtras, nombreDelMes, resumirDia, type Fecha } from '@complejo/dominio'
import { Avatar, Boton, IconoMetodo, Opciones, PlanoCampos, Tarjeta } from '@complejo/ui'
import { CalendarDays, ChevronDown, History, PencilLine } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ListaOtros } from './OtrosIngresos.tsx'
import { Pagina } from './Pagina.tsx'
import { irA } from './ruta.ts'
import { describirCambio, estaPendiente, useSistema } from './Sistema.tsx'

const VISTAS = [{ valor: 'dias', texto: 'Días' }, { valor: 'cambios', texto: 'Quién cambió qué' }] as const

export function Historial() {
  const [vista, setVista] = useState<'dias' | 'cambios'>('dias')
  return (
    <Pagina titulo="Historial" detalle="Días anteriores y quién cambió cada monto." accion={<Opciones nombre="Vista" opciones={VISTAS} valor={vista} alCambiar={setVista} />}>
      {vista === 'dias' ? <Dias /> : <Cambios />}
    </Pagina>
  )
}

function Dias() {
  const { ingresos, hoy, cargarDesde, pendientes } = useSistema()
  const [desde, setDesde] = useState(() => mesesAtras(hoy, 1))
  const [abierto, setAbierto] = useState<Fecha | null>(null)
  const dias = useMemo(() => (
    [...new Set(ingresos.filter(({ fecha }) => fecha >= desde).map(({ fecha }) => fecha))].sort().reverse().map((fecha) => resumirDia(ingresos, fecha))
  ), [ingresos, desde])
  const mesAnterior = mesesAtras(desde, 1)

  return (
    <Tarjeta titulo="Cierres por día" explicacion="Toca un día para ver sus campos o corregirlo." Icono={CalendarDays}>
      {dias.length === 0 && <p className="text-suave">Todavía no hay cierres registrados.</p>}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {dias.map(({ fecha, totales, campos, otros }) => (
          <li key={fecha} className="rounded-2xl bg-relieve/4">
            <button type="button" aria-expanded={abierto === fecha} onClick={() => setAbierto(abierto === fecha ? null : fecha)} className="flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-colors hover:bg-relieve/6">
              <span aria-hidden className="grid min-w-11 justify-items-center rounded-xl bg-relieve/6 px-1.5 py-1 leading-tight">
                <strong className="cifra">{Number(fecha.slice(8))}</strong><span className="text-[11px] text-suave">{nombreDelMes(fecha).slice(0, 3)}</span>
              </span>
              <span className="min-w-0 flex-1 font-semibold">
                <span className="inline-block first-letter:uppercase sm:hidden">{formatearFechaLarga(fecha).split(' ')[0]}</span>
                <span className="hidden first-letter:uppercase sm:inline-block">{formatearFechaLarga(fecha)}</span>
              </span>
              {(['yape', 'efectivo'] as const).map((metodo) => (
                <span key={metodo} className="cifra hidden w-32 items-center justify-end gap-1.5 text-suave xl:flex"><IconoMetodo metodo={metodo} />{formatearSoles(totales[metodo])}</span>
              ))}
              <span className="cifra shrink-0 text-right xl:w-28 font-bold">{formatearSoles(totales.total)}</span>
              <ChevronDown aria-hidden className={`size-5 shrink-0 text-suave transition-transform ${abierto === fecha ? 'rotate-180' : ''}`} />
            </button>
            {abierto === fecha && (
              <div className="grid gap-5 px-3 pb-5 pt-3">
                <div className="max-w-lg"><PlanoCampos campos={campos.map(({ campo, cierre }) => ({ campo, montos: cierre, enEspera: estaPendiente(pendientes, fecha, campo) }))} /></div>
                <ListaOtros otros={otros} />
                <Boton variante="borde" className="justify-self-start" onClick={() => irA(`registrar/${fecha}`)}><PencilLine aria-hidden />Corregir este día</Boton>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Boton variante="enlace" className="mt-4" onClick={() => { setDesde(mesAnterior); cargarDesde(mesAnterior) }}>Ver también {nombreDelMes(mesAnterior)}</Boton>
    </Tarjeta>
  )
}

function Cambios() {
  const { historial, academias } = useSistema()
  const nombres = useMemo(() => new Map(academias.map(({ id, nombre }) => [id, nombre])), [academias])
  const ahora = new Date()
  return (
    <Tarjeta titulo="Quién cambió qué" explicacion="Cada registro y corrección, del más nuevo al más antiguo." Icono={History}>
      {historial.length === 0 && <p className="text-suave">Aquí aparecerá cada registro y corrección, con el nombre de quien lo hizo.</p>}
      <ol className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {historial.map((linea) => {
          const total = (valor: Record<string, unknown>) => `Yape ${formatearSoles(Number(valor.yape))}, efectivo ${formatearSoles(Number(valor.efectivo))}`
          return (
            <li key={linea.id} className="flex gap-3 rounded-2xl bg-relieve/4 px-3 py-2.5">
              <Avatar nombre={linea.autorNombre} />
              <div className="grid min-w-0 flex-1 gap-x-6 gap-y-0.5 sm:grid-cols-[1fr_auto]">
              <p><strong>{linea.autorNombre}</strong> {describirCambio(linea, nombres)}</p>
              <time className="text-sm text-suave sm:text-right">{linea.actualizadoEn && formatearMomento(linea.actualizadoEn, ahora)}</time>
              <p className="cifra text-sm text-suave sm:col-span-2">
                {linea.tipo !== 'academia'
                  ? `${linea.tipo === 'cierre' ? 'Cierre' : 'Otro ingreso'} del ${formatearFechaLarga(linea.tipo === 'cierre' ? linea.documento.split('_')[0] ?? '' : String(linea.nuevo.fecha))}. ${linea.anterior ? `Antes: ${total(linea.anterior)}. Ahora: ` : ''}${total(linea.nuevo)}`
                  : linea.anterior && linea.anterior.deuda !== linea.nuevo.deuda && `Antes debía ${formatearSoles(Number(linea.anterior.deuda))}`}
              </p>
              </div>
            </li>
          )
        })}
      </ol>
    </Tarjeta>
  )
}
