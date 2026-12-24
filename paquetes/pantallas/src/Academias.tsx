import { crearAcademia, editarAcademia, mensajeDeError } from '@complejo/datos'
import { deudaTotal, formatearMonto, formatearSoles, leerMonto, type Academia } from '@complejo/dominio'
import { Avatar, Boton, Cifra, Dialogo, Entrada, Indicador, Insignia, Tarjeta } from '@complejo/ui'
import { CircleCheck, GraduationCap, HandCoins, Plus, Wallet } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Pagina } from './Pagina.tsx'
import { useSistema } from './Sistema.tsx'

// puedeAdministrar: crear, renombrar y desactivar. Solo se activa en la web de la laptop.
export function Academias({ puedeAdministrar = false }: { puedeAdministrar?: boolean }) {
  const { academias, pendientes } = useSistema()
  const [abierta, setAbierta] = useState<Academia | 'nueva' | null>(null)
  const activas = academias.filter(({ activa }) => activa)
  const inactivas = academias.filter(({ activa }) => !activa)
  const conDeuda = activas.filter(({ deuda }) => deuda > 0).length
  const esperando = (id: string) => pendientes.some(({ estado, operacion }) => (
    estado === 'en-espera' && operacion.tipo === 'academia' && operacion.academiaId === id
  ))

  const lista = (elementos: Academia[]) => (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2 xl:grid-cols-2">
      {elementos.map((academia) => (
        <li key={academia.id}>
          <button type="button" onClick={() => setAbierta(academia)} className="flex w-full items-center gap-3 rounded-2xl bg-relieve/4 px-3 py-2.5 text-left transition-colors hover:bg-relieve/8">
            <Avatar nombre={academia.nombre} />
            <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{academia.nombre}</span>
              {esperando(academia.id) && <span className="text-sm text-suave">Por enviar</span>}
            </span>
            {academia.deuda > 0
              ? <span className="cifra shrink-0 font-bold">{formatearSoles(academia.deuda)}</span>
              : <Insignia tono="bien"><CircleCheck aria-hidden />Al día</Insignia>}
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <Pagina titulo="Academias" detalle="Cuánto debe cada una en total." accion={puedeAdministrar && <Boton onClick={() => setAbierta('nueva')}><Plus aria-hidden />Agregar academia</Boton>}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Indicador Icono={Wallet} tono="nota" nombre="Deben en total" valor={<Cifra monto={deudaTotal(academias)} />} className="col-span-2 lg:col-span-1" />
        <Indicador Icono={HandCoins} tono="atencion" nombre="Con deuda" valor={conDeuda} />
        <Indicador Icono={CircleCheck} tono="bien" nombre="Al día" valor={activas.length - conDeuda} />
      </div>
      <Tarjeta titulo="Todas las academias" explicacion="Toca una para actualizar cuánto debe." Icono={GraduationCap}>
        {activas.length > 0 ? lista(activas) : (
          <p className="text-suave">{puedeAdministrar ? 'Agrega la primera academia para anotar cuánto debe.' : 'El administrador todavía no agregó academias.'}</p>
        )}
        {puedeAdministrar && inactivas.length > 0 && (
          <details className="mt-5"><summary className="w-fit cursor-pointer py-2 font-semibold text-suave">Desactivadas ({inactivas.length})</summary>{lista(inactivas)}</details>
        )}
      </Tarjeta>
      <Dialogo
        abierto={abierta !== null} alCerrar={() => setAbierta(null)}
        titulo={abierta === 'nueva' ? 'Agregar academia' : abierta?.nombre ?? ''}
        detalle="La deuda no cambia los ingresos. Si pagó, anota ese dinero en Registrar, en Otros ingresos."
      >
        {abierta && <Formulario key={abierta === 'nueva' ? 'nueva' : abierta.id} academia={abierta === 'nueva' ? null : abierta} puedeAdministrar={puedeAdministrar} alTerminar={() => setAbierta(null)} />}
      </Dialogo>
    </Pagina>
  )
}

function Formulario({ academia, puedeAdministrar, alTerminar }: { academia: Academia | null; puedeAdministrar: boolean; alTerminar: () => void }) {
  const { conexion, sesion, guardarDeuda, avisar } = useSistema()
  const [nombre, setNombre] = useState(academia?.nombre ?? '')
  const [deuda, setDeuda] = useState(academia ? formatearMonto(academia.deuda) : '')
  const [error, setError] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const monto = leerMonto(deuda || '0')

  async function hacer(accion: () => Promise<unknown>, aviso: string) {
    setOcupado(true)
    setError(null)
    try {
      await accion()
      avisar(aviso)
      alTerminar()
    } catch (fallo) {
      setError(mensajeDeError(fallo))
      setOcupado(false)
    }
  }
  function guardar(evento: FormEvent) {
    evento.preventDefault()
    if (monto === null) return
    void hacer(async () => {
      if (!academia) return crearAcademia(conexion.db, sesion, nombre, monto)
      const cambiaNombre = nombre.trim() !== academia.nombre
      if (cambiaNombre) await editarAcademia(conexion.db, sesion, academia.id, { nombre })
      // Renombrar sube la versión en 1: la deuda se envía sobre esa versión.
      if (monto !== academia.deuda) await guardarDeuda({ ...academia, version: academia.version + (cambiaNombre ? 1 : 0) }, monto)
    }, academia ? 'Academia guardada' : 'Academia agregada')
  }

  return (
    <form onSubmit={guardar} className="grid gap-4">
      {puedeAdministrar && <Entrada etiqueta="Nombre" value={nombre} maxLength={80} required onChange={(e) => setNombre(e.target.value)} />}
      <Entrada
        etiqueta="Cuánto debe en total" prefijo="S/" inputMode="decimal" placeholder="0.00" autoComplete="off"
        className="cifra text-xl font-bold" value={deuda} onFocus={(e) => e.target.select()} onChange={(e) => setDeuda(e.target.value)}
        error={monto === null ? 'Escribe un monto como 120 o 120.50.' : null}
      />
      {error && <p role="alert" className="text-peligro">{error}</p>}
      <div className="mt-2 flex flex-wrap justify-end gap-2">
        {puedeAdministrar && academia && (
          <Boton
            variante="fantasma" className="mr-auto" disabled={ocupado}
            onClick={() => void hacer(() => editarAcademia(conexion.db, sesion, academia.id, { activa: !academia.activa }), academia.activa ? 'Academia desactivada' : 'Academia reactivada')}
          >
            {academia.activa ? 'Desactivar' : 'Reactivar'}
          </Boton>
        )}
        <Boton type="submit" disabled={ocupado || monto === null || !nombre.trim()}>{academia ? 'Guardar' : 'Agregar'}</Boton>
      </div>
    </form>
  )
}
