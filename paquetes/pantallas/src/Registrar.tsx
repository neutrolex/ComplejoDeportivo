import {
  CAMPOS, claveCierre, errorDeCierre, formatearFechaLarga, formatearMonto, formatearSoles, leerMonto, resumirDia, sumarMontos,
  type Campo, type Cierre, type Fecha, type Montos,
} from '@complejo/dominio'
import { Boton, Cifra, Confirmacion, Entrada, IconoMetodo, NOMBRE_METODO, PlanoCampos, Tarjeta } from '@complejo/ui'
import { ArrowRight, LandPlot, PencilLine, Wallet } from 'lucide-react'
import { useState } from 'react'
import { TarjetaOtros } from './OtrosIngresos.tsx'
import { Pagina } from './Pagina.tsx'
import { estaPendiente, useSistema, type Borrador, type CierreNuevo } from './Sistema.tsx'

const METODOS = ['yape', 'efectivo'] as const

// Un monto vacío cuenta como cero si el otro sí se escribió.
function leerBorrador({ yape, efectivo }: Borrador): Montos | null {
  if (!yape.trim() && !efectivo.trim()) return null
  const montos = { yape: leerMonto(yape || '0'), efectivo: leerMonto(efectivo || '0') }
  return montos.yape === null || montos.efectivo === null ? null : { yape: montos.yape, efectivo: montos.efectivo }
}

function borradorDe(cierre: Cierre | undefined): Borrador {
  return cierre
    ? { yape: formatearMonto(cierre.yape), efectivo: formatearMonto(cierre.efectivo), versionBase: cierre.version }
    : { yape: '', efectivo: '', versionBase: 0 }
}

export function Registrar({ fechaInicial }: { fechaInicial?: Fecha }) {
  const { hoy, cierres, ingresos, pendientes, borradores, editarBorrador, guardarCierres, avisar, enLinea } = useSistema()
  const [fecha, setFecha] = useState(fechaInicial ?? hoy)
  const [campo, setCampo] = useState<Campo>(1)
  const [revisando, setRevisando] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  const filas = CAMPOS.map((numero) => {
    const clave = claveCierre(fecha, numero)
    const guardado = cierres.find((cierre) => cierre.fecha === fecha && cierre.campo === numero)
    const borrador = borradores[clave]
    const escrito = borrador ? leerBorrador(borrador) : null
    const cambio = escrito && (escrito.yape !== guardado?.yape || escrito.efectivo !== guardado.efectivo)
    return { campo: numero, clave, guardado, borrador, cambio: cambio ? escrito : null, montos: escrito ?? guardado ?? null }
  })
  const actual = filas.find((fila) => fila.campo === campo)
  const valores = actual?.borrador ?? borradorDe(actual?.guardado)
  const { otros } = resumirDia(ingresos, fecha)
  const totales = sumarMontos([...filas.flatMap(({ montos }) => montos ?? []), ...otros])
  const cambios = filas.flatMap(({ campo: numero, cambio, borrador, guardado }): (CierreNuevo & { antes?: Cierre })[] => (
    cambio && borrador ? [{ fecha, campo: numero, montos: cambio, versionBase: borrador.versionBase, antes: guardado }] : []
  ))
  const conError = filas.some(({ borrador }) => borrador && METODOS.some((m) => borrador[m].trim() && leerMonto(borrador[m]) === null))
  const errorFecha = errorDeCierre({ fecha, campo, yape: 0, efectivo: 0 }, hoy)

  async function guardar() {
    setOcupado(true)
    await guardarCierres(cambios)
    for (const { campo: numero } of cambios) editarBorrador(claveCierre(fecha, numero), null)
    setOcupado(false)
    setRevisando(false)
    avisar(enLinea ? 'Cierre guardado' : 'Guardado en este equipo. Se enviará al volver la conexión.')
  }

  return (
    <Pagina titulo="Registrar cierre" detalle="Elige el día, anota lo que entró en cada campo y los otros ingresos.">
      {/* En el celular: plano, montos del campo, otros ingresos y total. En pantalla grande, dos columnas. */}
      <div className="grid items-start grid-cols-[minmax(0,1fr)] gap-4 md:max-xl:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 max-xl:contents">
        <Tarjeta className="md:max-xl:col-span-2" titulo="Elige un campo" explicacion="Toca un campo para escribir sus montos." Icono={LandPlot}>
          <div className="mb-6 max-w-56">
            <Entrada
              etiqueta="Día del cierre" type="date" max={hoy} value={fecha} error={errorFecha}
              ayuda={formatearFechaLarga(fecha)} onChange={(e) => e.target.value && setFecha(e.target.value)}
            />
          </div>
          <PlanoCampos
            campos={filas.map(({ campo: numero, montos }) => ({ campo: numero, montos, enEspera: estaPendiente(pendientes, fecha, numero) }))}
            seleccionado={campo} alElegir={setCampo}
          />
        </Tarjeta>
        <TarjetaOtros className="max-md:order-2 md:max-xl:order-3 md:max-xl:col-span-2" key={fecha} fecha={fecha} otros={otros} bloqueada={errorFecha !== null} />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 max-xl:contents">
          <Tarjeta className="max-xl:order-1" titulo={`Campo ${campo}`} Icono={PencilLine}>
            <div className="grid gap-4">
              {METODOS.map((metodo) => (
                <Entrada
                  key={`${campo}-${metodo}`}
                  etiqueta={<><IconoMetodo metodo={metodo} />{NOMBRE_METODO[metodo]}</>}
                  prefijo="S/" inputMode="decimal" placeholder="0.00" autoComplete="off"
                  className="cifra text-xl font-bold placeholder:font-normal"
                  value={valores[metodo]}
                  error={valores[metodo].trim() && leerMonto(valores[metodo]) === null ? 'Escribe un monto como 120 o 120.50.' : null}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => editarBorrador(claveCierre(fecha, campo), { ...valores, [metodo]: e.target.value })}
                />
              ))}
              {campo < 4 && (
                <Boton variante="enlace" tamano="pequeno" className="justify-self-start" onClick={() => setCampo((campo + 1) as Campo)}>
                  Seguir con el campo {campo + 1}<ArrowRight aria-hidden />
                </Boton>
              )}
            </div>
          </Tarjeta>

          <Tarjeta className="max-md:order-3 md:max-xl:order-2" titulo="Total del día" Icono={Wallet}>
            <dl className="grid gap-2">
              {METODOS.map((metodo) => (
                <div key={metodo} className="flex items-center justify-between">
                  <dt className="flex items-center gap-1.5 text-suave"><IconoMetodo metodo={metodo} />{NOMBRE_METODO[metodo]}</dt>
                  <dd><Cifra monto={totales[metodo]} className="font-bold" /></dd>
                </div>
              ))}
              {otros.length > 0 && <p className="cifra text-sm text-suave">Incluye {formatearSoles(sumarMontos(otros).total)} de otros ingresos.</p>}
              <div className="mt-1 flex items-baseline justify-between border-t border-borde pt-3">
                <dt className="font-bold">Todo junto</dt>
                <dd><Cifra monto={totales.total} className="text-2xl font-bold tracking-tight" /></dd>
              </div>
            </dl>
            <Boton className="mt-5 w-full" disabled={cambios.length === 0 || conError || errorFecha !== null} onClick={() => setRevisando(true)}>
              Revisar y guardar
            </Boton>
          </Tarjeta>
        </div>
      </div>

      <Confirmacion
        abierto={revisando} titulo="Guardar cierre" detalle={`Se guardará el ${formatearFechaLarga(fecha)}.`}
        textoConfirmar={ocupado ? 'Guardando…' : 'Guardar'} ocupado={ocupado}
        alCancelar={() => setRevisando(false)} alConfirmar={() => void guardar()}
      >
        <ul className="grid gap-3">
          {cambios.map(({ campo: numero, montos, antes }) => (
            <li key={numero} className="rounded-[18px] bg-relieve/5 px-4 py-3">
              <strong>Campo {numero}</strong>
              <p className="cifra">Yape {formatearSoles(montos.yape)}, efectivo {formatearSoles(montos.efectivo)}</p>
              {antes && <p className="cifra text-sm text-suave">Antes: Yape {formatearSoles(antes.yape)}, efectivo {formatearSoles(antes.efectivo)}</p>}
            </li>
          ))}
        </ul>
      </Confirmacion>
    </Pagina>
  )
}
