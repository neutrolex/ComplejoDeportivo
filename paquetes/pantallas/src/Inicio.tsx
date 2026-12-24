import { deudaTotal, formatearFechaLarga, formatearSoles, resumirDia, sumarDias, sumarMontos, type Fecha } from '@complejo/dominio'
import { Anillo, Boton, Cifra, Indicador, Leyenda, Opciones, PlanoCampos, Rotulo, Tarjeta } from '@complejo/ui'
import { Banknote, ChartNoAxesCombined, ChartPie, ClipboardList, GraduationCap, LandPlot, Smartphone, Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DetalleDia } from './DetalleDia.tsx'
import { ListaOtros } from './OtrosIngresos.tsx'
import { Pagina } from './Pagina.tsx'
import { irA } from './ruta.ts'
import { estaPendiente, useSistema } from './Sistema.tsx'
import { TarjetaMes } from './TarjetaMes.tsx'
import { TarjetaSemana } from './TarjetaSemana.tsx'

const DIAS = [{ valor: 'ayer', texto: 'Ayer' }, { valor: 'hoy', texto: 'Hoy' }] as const

export function Inicio() {
  const { ingresos, academias, hoy, pendientes, cargando } = useSistema()
  const [dia, setDia] = useState<'ayer' | 'hoy'>('ayer')
  const [detalle, setDetalle] = useState<Fecha | null>(null)
  const fecha = dia === 'hoy' ? hoy : sumarDias(hoy, -1)
  const resumen = useMemo(() => resumirDia(ingresos, fecha), [ingresos, fecha])

  const { totales, otros } = resumen
  const deDonde = otros.length > 0 ? 'Campos y otros ingresos' : 'Los 4 campos'
  const registrados = resumen.campos.filter(({ cierre }) => cierre).length
  const conDeuda = academias.filter(({ activa, deuda }) => activa && deuda > 0).length

  if (cargando) return <p className="py-20 text-center text-suave">Cargando los cierres…</p>
  return (
    <Pagina
      titulo={dia === 'hoy' ? 'Hoy' : 'Ayer'} detalle={formatearFechaLarga(fecha)}
      accion={<>
        <Opciones nombre="Día" opciones={DIAS} valor={dia} alCambiar={setDia} />
        <Boton onClick={() => irA('registrar')}><ClipboardList aria-hidden />Registrar cierre</Boton>
      </>}
    >
      <Rotulo>Lo que entró</Rotulo>
      <section aria-label="Lo que entró" className="-mt-2 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Indicador
          Icono={Wallet} tono="nota" nombre={dia === 'hoy' ? 'Ingresó hoy' : 'Ingresó ayer'} className="col-span-2 sm:col-span-1"
          valor={<Cifra monto={totales.total} />} nota={`${registrados} de 4 campos registrados${otros.length > 0 ? `. Incluye ${formatearSoles(sumarMontos(otros).total)} de otros ingresos` : ''}`}
        />
        <Indicador Icono={Smartphone} tono="yape" nombre="Yape" valor={<Cifra monto={totales.yape} />} nota={deDonde} />
        <Indicador Icono={Banknote} tono="efectivo" nombre="Efectivo" valor={<Cifra monto={totales.efectivo} />} nota={deDonde} />
        <Indicador
          Icono={GraduationCap} tono={conDeuda > 0 ? 'atencion' : 'bien'} nombre="Deben las academias" enlace="#/academias" className="col-span-2 sm:col-span-1"
          valor={<Cifra monto={deudaTotal(academias)} />} nota={conDeuda === 0 ? 'Todas al día' : conDeuda === 1 ? '1 academia con deuda' : `${conDeuda} academias con deuda`}
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Tarjeta titulo="Los 4 campos" explicacion="Cuánto entró en cada campo. El color muestra qué parte fue Yape y qué parte efectivo." Icono={LandPlot} extra={<Leyenda className="hidden pt-1 md:flex" />}>
          <PlanoCampos
            campos={resumen.campos.map(({ campo, cierre }) => ({ campo, montos: cierre, enEspera: estaPendiente(pendientes, fecha, campo) }))}
          />
          {otros.length > 0 && <div className="mt-5"><ListaOtros otros={otros} /></div>}
          {registrados < 4 && (
            <Boton variante="borde" className="mt-5" onClick={() => irA(`registrar/${fecha}`)}>Registrar lo que falta</Boton>
          )}
        </Tarjeta>
        <Tarjeta titulo="Cómo pagaron" explicacion="De todo lo que entró en el día, qué parte llegó por cada medio." Icono={ChartPie}><Anillo totales={totales} /></Tarjeta>
      </div>

      <Rotulo>Cómo va el complejo</Rotulo>
      <div className="-mt-2 grid gap-4 lg:grid-cols-2">
        <TarjetaSemana alElegir={setDetalle} />
        <TarjetaMes />
      </div>
      <Boton variante="borde" className="justify-self-start" onClick={() => irA('cuentas')}><ChartNoAxesCombined aria-hidden />Ver todas las cuentas</Boton>
      <DetalleDia fecha={detalle} alCambiar={setDetalle} />
    </Pagina>
  )
}
