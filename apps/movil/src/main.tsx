import { conectar, PROYECTO, PROYECTO_DEMO } from '@complejo/datos'
import { Academias, Acceso, Cuentas, Historial, Inicio, Marco, Registrar, useRuta, useSistema, type Enlace } from '@complejo/pantallas'
import { Boton, ProveedorTema } from '@complejo/ui'
import '@complejo/ui/estilos.css'
import { ChartNoAxesCombined, ClipboardList, GraduationCap, History, House } from 'lucide-react'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Instalar } from './Instalar.tsx'
import { estaInstalada, faltaInstalar, prepararIphone } from './iphone.ts'
import { prepararAndroid } from './nativo.ts'

// Las mismas pantallas de la web, sin Usuarios: las cuentas solo se crean desde la laptop.
const ENLACES: Enlace[] = [
  { ruta: '', nombre: 'Inicio', Icono: House },
  { ruta: 'registrar', nombre: 'Registrar', Icono: ClipboardList },
  { ruta: 'cuentas', nombre: 'Cuentas', Icono: ChartNoAxesCombined },
  { ruta: 'academias', nombre: 'Academias', Icono: GraduationCap },
  { ruta: 'historial', nombre: 'Historial', Icono: History },
]

function Pantalla() {
  const [nombre, detalle] = useRuta().split('/')
  const { hoy, esAdmin } = useSistema()
  switch (nombre) {
    case 'registrar': return <Registrar key={detalle ?? hoy} fechaInicial={detalle} />
    case 'cuentas': return <Cuentas />
    case 'academias': return <Academias puedeAdministrar={esAdmin} />
    case 'historial': return <Historial />
    default: return <Inicio />
  }
}

const demo = import.meta.env.MODE === 'demo'
const conexion = conectar(demo ? PROYECTO_DEMO : PROYECTO, { usarSimulador: demo, unaSolaVentana: estaInstalada })

function App() {
  const [instalar, setInstalar] = useState(faltaInstalar)
  const [versionNueva, setVersionNueva] = useState(false)
  useEffect(() => prepararIphone(() => setVersionNueva(true)), [])

  if (instalar) return <Instalar alSeguir={() => setInstalar(false)} />
  return (
    <>
      <Acceso conexion={conexion} borrarCopiaAlSalir><Marco enlaces={ENLACES}><Pantalla /></Marco></Acceso>
      {versionNueva && (
        // No se recarga sola: alguien podría estar escribiendo un monto.
        <div role="status" className="vidrio-dialogo fixed inset-x-3 top-[calc(5rem+env(safe-area-inset-top))] z-40 mx-auto flex max-w-[460px] items-center justify-between gap-3 rounded-[18px] px-4 py-3">
          <p>Hay una versión nueva de la app.</p>
          <Boton tamano="pequeno" onClick={() => window.location.reload()}>Actualizar</Boton>
        </div>
      )}
    </>
  )
}

prepararAndroid()
createRoot(document.getElementById('raiz') as HTMLElement).render(<StrictMode><ProveedorTema><App /></ProveedorTema></StrictMode>)
