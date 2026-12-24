import { conectar, PROYECTO, PROYECTO_DEMO } from '@complejo/datos'
import { Academias, Acceso, Cuentas, Historial, Inicio, Marco, Registrar, useRuta, useSistema, type Enlace } from '@complejo/pantallas'
import { ProveedorTema } from '@complejo/ui'
import '@complejo/ui/estilos.css'
import { ChartNoAxesCombined, ClipboardList, GraduationCap, History, House } from 'lucide-react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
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
const conexion = conectar(demo ? PROYECTO_DEMO : PROYECTO, { usarSimulador: demo, unaSolaVentana: true })
prepararAndroid()
createRoot(document.getElementById('raiz') as HTMLElement).render(
  <StrictMode>
    <ProveedorTema>
      <Acceso conexion={conexion} borrarCopiaAlSalir><Marco enlaces={ENLACES}><Pantalla /></Marco></Acceso>
    </ProveedorTema>
  </StrictMode>,
)
