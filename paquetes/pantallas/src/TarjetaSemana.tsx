import { conMayuscula, formatearFechaCorta, formatearFechaLarga, formatearRango, formatearSoles, mesesAtras, lunesDeLaSemana, resumirSemana, sumarDias, variacion, type Fecha } from '@complejo/dominio'
import { Barras, Boton, Leyenda, Paginador, PieDeGrafico, TablaBarras, Tarjeta, Variacion } from '@complejo/ui'
import { ChartColumn, Table2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSistema } from './Sistema.tsx'

const sumar = (semana: ReturnType<typeof resumirSemana>) => semana.reduce((total, { totales }) => total + totales.total, 0)

// La semana de lunes a domingo. Las flechas llevan a semanas anteriores y cada día se puede abrir.
export function TarjetaSemana({ alElegir }: { alElegir: (fecha: Fecha) => void }) {
  const { ingresos, hoy, cubiertoDesde, cargarDesde } = useSistema()
  const [atras, setAtras] = useState(0)
  const [enTabla, setEnTabla] = useState(false)

  const desde = sumarDias(lunesDeLaSemana(hoy), -7 * atras)
  const hasta = sumarDias(desde, 6)
  const semana = useMemo(() => resumirSemana(ingresos, desde), [ingresos, desde])
  const anterior = useMemo(() => resumirSemana(ingresos, sumarDias(desde, -7)), [ingresos, desde])
  const hayAntes = ingresos.some(({ fecha }) => fecha < desde)
  const cargando = sumarDias(desde, -7) < cubiertoDesde
  // Al ir hacia atrás se adelanta un mes de datos, para que la flecha responda al instante.
  useEffect(() => {
    const semanaDeAntes = sumarDias(desde, -7)
    cargarDesde(atras === 0 ? semanaDeAntes : mesesAtras(semanaDeAntes, 1))
  }, [atras, desde, cargarDesde])

  const mejor = semana.reduce((mayor, dia) => (dia.totales.total > mayor.totales.total ? dia : mayor))
  const barras = semana.map(({ fecha, totales }) => {
    const [nombre = '', detalle = ''] = formatearFechaCorta(fecha).split(' ')
    return { clave: fecha, nombre: conMayuscula(nombre), detalle, porVenir: fecha > hoy, descripcion: formatearFechaLarga(fecha), totales }
  })
  // Con la semana a medias no se muestra flecha: frente a una semana completa siempre diría que baja.
  return (
    <Tarjeta
      titulo={atras === 0 ? 'Esta semana' : atras === 1 ? 'La semana pasada' : `Hace ${atras} semanas`}
      explicacion="De lunes a domingo. Toca un día para ver cuánto dejó cada campo." Icono={ChartColumn}
      extra={(
        <Boton variante="enlace" tamano="pequeno" className="-mt-1" aria-pressed={enTabla} onClick={() => setEnTabla(!enTabla)}>
          {enTabla ? <ChartColumn aria-hidden /> : <Table2 aria-hidden />}{enTabla ? 'Ver gráfico' : 'Ver tabla'}
        </Boton>
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Paginador
          texto={formatearRango(desde, hasta)} anterior="Semana anterior" siguiente="Semana siguiente"
          alAnterior={hayAntes ? () => setAtras(atras + 1) : undefined}
          alSiguiente={atras > 0 ? () => setAtras(atras - 1) : undefined}
        />
        <Leyenda />
      </div>
      {enTabla ? <TablaBarras barras={barras} titulo="Día" alElegir={alElegir} /> : <Barras barras={barras} resaltada={mejor.totales.total > 0 ? mejor.fecha : undefined} alElegir={alElegir} />}
      <PieDeGrafico datos={[
        { nombre: atras === 0 ? 'Va de la semana' : 'Toda la semana', valor: <span className="flex flex-wrap items-center gap-x-2">{formatearSoles(sumar(semana))}{!cargando && atras > 0 && <Variacion porciento={variacion(sumar(semana), sumar(anterior))} />}</span> },
        { nombre: 'La semana anterior, completa', valor: cargando ? 'Cargando…' : formatearSoles(sumar(anterior)) },
      ]} />
    </Tarjeta>
  )
}
