import {
  cierresFaltantes, conMayuscula, cuentasDelMes, estimarCierreDelMes, formatearFechaCorta, formatearFechaLarga, formatearSoles, mesesAtras,
  nombreDelDia, nombreDelMes, primerDiaDelMes, sumarMontos, ultimoDiaDelMes, variacion, type CuentasDelMes, type Fecha,
} from '@complejo/dominio'
import {
  Anillo, BarraRepartida, Barras, Boton, Cifra, Indicador, Leyenda, Paginador, Rotulo, TablaBarras, Tarjeta, Variacion,
} from '@complejo/ui'
import { CalendarCheck, CalendarDays, ChartColumn, ChartPie, CircleCheck, LandPlot, Sparkles, Table2, Target, TriangleAlert, Trophy, Wallet } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { DetalleDia } from './DetalleDia.tsx'
import { Pagina } from './Pagina.tsx'
import { irA } from './ruta.ts'
import { useSistema } from './Sistema.tsx'

const MESES_EN_GRAFICO = 6
const FALTANTES_A_LA_VISTA = 5

// Las cuentas para los dueños: si el negocio sube o baja, y por qué.
export function Cuentas() {
  const { cierres, ingresos, hoy, cubiertoDesde, cargarDesde } = useSistema()
  const mesActual = primerDiaDelMes(hoy)
  const [mes, setMes] = useState(mesActual)
  const [detalle, setDetalle] = useState<Fecha | null>(null)

  // El gráfico termina en el mes actual; si se elige uno más antiguo, termina en ese.
  const finGrafico = mes < mesesAtras(mesActual, MESES_EN_GRAFICO - 1) ? mes : mesActual
  const inicio = mesesAtras(finGrafico, MESES_EN_GRAFICO)
  useEffect(() => cargarDesde(inicio), [inicio, cargarDesde])
  const cargando = cubiertoDesde > inicio

  const anterior = mesesAtras(mes, 1)
  const cuentas = useMemo(() => cuentasDelMes(ingresos, mes, hoy), [ingresos, mes, hoy])
  const antes = useMemo(() => cuentasDelMes(ingresos, anterior, hoy), [ingresos, anterior, hoy])
  const estimado = useMemo(() => (mes === mesActual ? estimarCierreDelMes(ingresos, hoy) : null), [ingresos, hoy, mes, mesActual])
  const faltantes = useMemo(() => cierresFaltantes(cierres, mes, hoy), [cierres, mes, hoy])
  const meses = useMemo(() => Array.from({ length: MESES_EN_GRAFICO }, (_, i) => {
    const inicioMes = mesesAtras(finGrafico, MESES_EN_GRAFICO - 1 - i)
    const totales = sumarMontos(ingresos.filter(({ fecha }) => fecha >= inicioMes && fecha <= ultimoDiaDelMes(inicioMes)))
    const nombre = nombreDelMes(inicioMes)
    return { clave: inicioMes, nombre: conMayuscula(nombre.slice(0, 3)), detalle: inicioMes.slice(0, 4), descripcion: `${nombre} de ${inicioMes.slice(0, 4)}`, totales }
  }), [ingresos, finGrafico])

  const nombre = nombreDelMes(mes)
  const nombreAntes = nombreDelMes(anterior)
  const hayAntes = ingresos.some(({ fecha }) => fecha < mes)
  const siguiente = mesesAtras(mes, -1)

  return (
    <Pagina
      titulo="Cuentas" detalle="Cómo va el negocio: si sube, si baja y dónde."
      accion={(
        <Paginador
          texto={`${conMayuscula(nombre)} ${mes.slice(0, 4)}`} anterior="Mes anterior" siguiente="Mes siguiente"
          alAnterior={hayAntes ? () => setMes(anterior) : undefined}
          alSiguiente={siguiente <= mesActual ? () => setMes(siguiente) : undefined}
        />
      )}
    >
      {cargando && <p role="status" className="text-sm text-suave">Cargando los meses anteriores…</p>}
      <section aria-label={`Resumen de ${nombre}`} className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Indicador
          Icono={Wallet} tono="nota" nombre={mes === mesActual ? `Va de ${nombre}` : `Todo ${nombre}`} valor={<Cifra monto={cuentas.totales.total} />}
          cambio={mes !== mesActual && !cargando && <Variacion porciento={variacion(cuentas.totales.total, antes.totales.total)} />}
          nota={`${conMayuscula(nombreAntes)} completo: ${formatearSoles(antes.totales.total)}`}
        />
        <Indicador
          Icono={CalendarCheck} tono="nota" nombre="Promedio por día" valor={<Cifra monto={cuentas.promedioPorDia} />}
          cambio={!cargando && <Variacion porciento={variacion(cuentas.promedioPorDia, antes.promedioPorDia)} />}
          nota={`${conMayuscula(nombreAntes)}: ${formatearSoles(antes.promedioPorDia)} por día`}
        />
        {mes === mesActual ? (
          <Indicador
            Icono={Target} tono="nota" nombre={`${conMayuscula(nombre)} cerraría en`} valor={estimado === null ? 'Aún no se sabe' : formatearSoles(estimado)}
            cambio={estimado !== null && !cargando && <Variacion porciento={variacion(estimado, antes.totales.total)} />}
            nota={estimado === null ? 'Hace falta una semana de cierres' : 'Cálculo según las últimas 4 semanas'}
          />
        ) : <Indicador Icono={CalendarDays} tono="nota" nombre="Días con cierre" valor={cuentas.diasTrabajados} nota={`${conMayuscula(nombreAntes)}: ${antes.diasTrabajados}`} />}
        <Indicador
          Icono={Trophy} tono="nota" nombre="El mejor día" valor={cuentas.mejorDia ? formatearSoles(cuentas.mejorDia.total) : 'Sin cierres'}
          nota={cuentas.mejorDia && (
            <button type="button" className="text-left font-semibold text-acento hover:underline" onClick={() => setDetalle(cuentas.mejorDia?.fecha ?? null)}>
              {conMayuscula(formatearFechaLarga(cuentas.mejorDia.fecha))}
            </button>
          )}
        />
      </section>
      {cuentas.diasTrabajados > 0 && antes.diasTrabajados > 0 && !cargando && <Lectura cuentas={cuentas} antes={antes} nombreAntes={nombreAntes} />}

      <div className="grid gap-4 xl:grid-cols-2">
        <Origen cuentas={cuentas} antes={antes} nombreAntes={nombreAntes} />
        <PorMes meses={meses} mes={mes} alElegir={setMes} />
        <PorDiaDeLaSemana cuentas={cuentas} />
        <Tarjeta titulo="Yape o efectivo" explicacion={`Cómo pagaron en ${nombre}.`} Icono={ChartPie}>
          <Anillo totales={cuentas.totales} />
          {antes.totales.total > 0 && <p className="mt-3 text-sm text-secundario">En {nombreAntes}, el {Math.round((antes.totales.yape / antes.totales.total) * 100)} % entró por Yape.</p>}
        </Tarjeta>
      </div>

      <Rotulo>Control</Rotulo>
      <Tarjeta
        className="-mt-2" Icono={faltantes.length > 0 ? TriangleAlert : CircleCheck}
        titulo={faltantes.length > 0 ? `Faltan cierres en ${faltantes.length === 1 ? '1 día' : `${faltantes.length} días`}` : 'No falta ningún cierre'}
        explicacion={faltantes.length > 0 ? 'Si un campo no abrió, regístralo en 0.00 y dejará de aparecer aquí.' : `Todos los campos están registrados en ${nombre}.`}
      >
        {faltantes.length > 0 && <Faltantes lista={faltantes} />}
      </Tarjeta>
      <DetalleDia fecha={detalle} alCambiar={setDetalle} />
    </Pagina>
  )
}

// La conclusión en palabras: hacia dónde va el mes y qué pesa más en ese cambio.
function Lectura({ cuentas, antes, nombreAntes }: { cuentas: CuentasDelMes; antes: CuentasDelMes; nombreAntes: string }) {
  const cambio = cuentas.promedioPorDia - antes.promedioPorDia
  const cambios = cuentas.campos.map(({ campo, promedioPorDia }, i) => ({ nombre: `el campo ${campo}`, cambio: promedioPorDia - (antes.campos[i]?.promedioPorDia ?? 0) }))
  cambios.push({ nombre: 'los otros ingresos', cambio: cuentas.otros.promedioPorDia - antes.otros.promedioPorDia })
  const responsable = cambios.reduce((mayor, otro) => ((cambio >= 0 ? otro.cambio > mayor.cambio : otro.cambio < mayor.cambio) ? otro : mayor))
  return (
    <p className="vidrio flex items-start gap-3 rounded-3xl px-4 py-3 text-pretty text-secundario">
      <Sparkles aria-hidden className="mt-0.5 size-5 shrink-0 text-nota" />
      {cambio === 0 ? <span>Cada día deja lo mismo que en {nombreAntes}.</span> : (
        <span>
          Cada día deja <strong className="cifra text-tinta">{formatearSoles(Math.abs(cambio))} {cambio > 0 ? 'más' : 'menos'}</strong> que en {nombreAntes}.{' '}
          Lo que más {cambio > 0 ? 'subió' : 'bajó'}: <strong className="text-tinta">{responsable.nombre}</strong>,{' '}
          <span className="cifra">{formatearSoles(Math.abs(responsable.cambio))}</span> {responsable.cambio >= 0 ? 'más' : 'menos'} por día.
        </span>
      )}
    </p>
  )
}

function Origen({ cuentas, antes, nombreAntes }: { cuentas: CuentasDelMes; antes: CuentasDelMes; nombreAntes: string }) {
  const filas = [
    ...cuentas.campos.map(({ campo, ...cuenta }, i) => ({ nombre: `Campo ${campo}`, ...cuenta, antes: antes.campos[i]?.promedioPorDia ?? 0 })),
    { nombre: 'Otros ingresos', ...cuentas.otros, antes: antes.otros.promedioPorDia },
  ]
  const maximo = Math.max(...filas.map(({ totales }) => totales.total), 1)
  return (
    <Tarjeta titulo="De dónde viene el ingreso" explicacion={`Cada campo y los otros ingresos. La flecha compara el promedio por día con ${nombreAntes}.`} Icono={LandPlot}>
      <ul className="grid gap-4">
        {filas.map(({ nombre, totales, promedioPorDia, antes: promedioAntes }) => (
          <li key={nombre} className="grid gap-1.5">
            <div className="flex flex-wrap items-center gap-x-2">
              <strong>{nombre}</strong><Variacion porciento={variacion(promedioPorDia, promedioAntes)} />
              <span className="cifra ml-auto font-bold">{formatearSoles(totales.total)}</span>
            </div>
            <BarraRepartida totales={totales} parte={totales.total / maximo} />
            <p className="cifra flex flex-wrap justify-between gap-x-3 text-xs text-suave">
              <span>Yape {formatearSoles(totales.yape)}, efectivo {formatearSoles(totales.efectivo)}</span><span>{formatearSoles(promedioPorDia)} por día</span>
            </p>
          </li>
        ))}
      </ul>
      <Leyenda className="mt-4" />
    </Tarjeta>
  )
}

function PorMes({ meses, mes, alElegir }: { meses: Parameters<typeof Barras>[0]['barras']; mes: Fecha; alElegir: (mes: Fecha) => void }) {
  const [enTabla, setEnTabla] = useState(false)
  return (
    <Tarjeta
      titulo="Mes a mes" explicacion="Toca un mes para ver sus cuentas." Icono={ChartColumn}
      extra={(
        <Boton variante="enlace" tamano="pequeno" className="-mt-1" aria-pressed={enTabla} onClick={() => setEnTabla(!enTabla)}>
          {enTabla ? <ChartColumn aria-hidden /> : <Table2 aria-hidden />}{enTabla ? 'Ver gráfico' : 'Ver tabla'}
        </Boton>
      )}
    >
      <Leyenda className="mb-4" />
      {enTabla ? <TablaBarras barras={meses} titulo="Mes" alElegir={alElegir} /> : <Barras barras={meses} resaltada={mes} alElegir={alElegir} />}
    </Tarjeta>
  )
}

function PorDiaDeLaSemana({ cuentas }: { cuentas: CuentasDelMes }) {
  const conDatos = cuentas.diasDeLaSemana.filter(({ veces }) => veces > 0)
  const maximo = Math.max(...conDatos.map(({ promedio }) => promedio), 1)
  const fuerte = conDatos.reduce((mayor, dia) => (dia.promedio > (mayor?.promedio ?? -1) ? dia : mayor), conDatos[0])
  const flojo = conDatos.reduce((menor, dia) => (dia.promedio < (menor?.promedio ?? Infinity) ? dia : menor), conDatos[0])
  return (
    <Tarjeta titulo="Qué días entra más" explicacion="El promedio de cada día de la semana en el mes." Icono={CalendarDays}>
      <ul className="grid gap-2.5">
        {cuentas.diasDeLaSemana.map(({ dia, promedio, veces }) => (
          <li key={dia} className="grid grid-cols-[5.5rem_minmax(0,1fr)_6rem] items-center gap-3 text-sm">
            <span className={dia === fuerte?.dia ? 'font-bold' : 'text-secundario'}>{conMayuscula(nombreDelDia(dia))}</span>
            <span className="h-3 overflow-hidden rounded-full bg-relieve/10"><span className="block h-full rounded-full bg-nota transition-[width] duration-500" style={{ width: `${(promedio / maximo) * 100}%` }} /></span>
            <span className="cifra text-right font-semibold">{veces > 0 ? formatearSoles(promedio) : 'Sin datos'}</span>
          </li>
        ))}
      </ul>
      {fuerte && flojo && conDatos.length > 1 && (
        <p className="mt-4 text-sm text-secundario">El {nombreDelDia(fuerte.dia)} es el día más fuerte y el {nombreDelDia(flojo.dia)}, el más flojo.</p>
      )}
    </Tarjeta>
  )
}

function Faltantes({ lista }: { lista: ReturnType<typeof cierresFaltantes> }) {
  const [todos, setTodos] = useState(false)
  return (
    <>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {(todos ? lista : lista.slice(0, FALTANTES_A_LA_VISTA)).map(({ fecha, campos }) => (
          <li key={fecha} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-relieve/4 px-3 py-2">
            <strong className="min-w-16">{conMayuscula(formatearFechaCorta(fecha))}</strong>
            <span className="flex-1 text-sm text-secundario">{campos.length === 4 ? 'Ningún campo registrado' : `Falta ${campos.length === 1 ? 'el campo' : 'los campos'} ${new Intl.ListFormat('es').format(campos.map(String))}`}</span>
            <Boton variante="enlace" tamano="pequeno" onClick={() => irA(`registrar/${fecha}`)}>Registrar</Boton>
          </li>
        ))}
      </ul>
      {!todos && lista.length > FALTANTES_A_LA_VISTA && <Boton variante="enlace" className="mt-3" onClick={() => setTodos(true)}>Ver los {lista.length} días</Boton>}
    </>
  )
}
