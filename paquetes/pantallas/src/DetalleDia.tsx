import { conMayuscula, formatearFechaCorta, formatearFechaLarga, resumirDia, sumarDias, type Fecha } from '@complejo/dominio'
import { Boton, Cifra, Dialogo, IconoMetodo, Paginador, PlanoCampos } from '@complejo/ui'
import { PencilLine } from 'lucide-react'
import { ListaOtros } from './OtrosIngresos.tsx'
import { irA } from './ruta.ts'
import { estaPendiente, useSistema } from './Sistema.tsx'

// Ventana con lo que dejó cada campo en un día, en Yape y en efectivo.
export function DetalleDia({ fecha, alCambiar }: { fecha: Fecha | null; alCambiar: (fecha: Fecha | null) => void }) {
  const { ingresos, hoy, pendientes, cubiertoDesde } = useSistema()
  const resumen = fecha ? resumirDia(ingresos, fecha) : null
  const anterior = fecha ? sumarDias(fecha, -1) : ''

  return (
    <Dialogo abierto={fecha !== null} titulo={fecha ? conMayuscula(formatearFechaLarga(fecha)) : ''} detalle="Lo que entró en cada campo y los otros ingresos." alCerrar={() => alCambiar(null)}>
      {fecha && resumen && (
        <div className="grid gap-5">
          <PlanoCampos campos={resumen.campos.map(({ campo, cierre }) => ({ campo, montos: cierre, enEspera: estaPendiente(pendientes, fecha, campo) }))} />
          <ListaOtros otros={resumen.otros} />
          <dl className="grid gap-2 rounded-2xl bg-relieve/5 px-4 py-3">
            {(['yape', 'efectivo'] as const).map((metodo) => (
              <div key={metodo} className="flex items-center justify-between">
                <dt className="flex items-center gap-2 text-sm"><IconoMetodo metodo={metodo} />{metodo === 'yape' ? 'Todo el Yape' : 'Todo el efectivo'}</dt>
                <dd><Cifra monto={resumen.totales[metodo]} className="font-semibold" /></dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between border-t border-borde pt-2">
              <dt className="font-bold">Total del día</dt><dd><Cifra monto={resumen.totales.total} className="text-xl font-bold" /></dd>
            </div>
          </dl>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Paginador
              texto={conMayuscula(formatearFechaCorta(fecha))} anterior="Día anterior" siguiente="Día siguiente"
              alAnterior={anterior >= cubiertoDesde ? () => alCambiar(anterior) : undefined}
              alSiguiente={fecha < hoy ? () => alCambiar(sumarDias(fecha, 1)) : undefined}
            />
            <Boton variante="borde" onClick={() => irA(`registrar/${fecha}`)}><PencilLine aria-hidden />Corregir este día</Boton>
          </div>
        </div>
      )}
    </Dialogo>
  )
}
