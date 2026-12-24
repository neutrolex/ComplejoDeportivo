import { conectar, PROYECTO, PROYECTO_DEMO } from '@complejo/datos'
import { Academias, Acceso, Cuentas, Historial, Inicio, Marco, Registrar, useRuta, useSistema, type Enlace } from '@complejo/pantallas'
import { ProveedorTema } from '@complejo/ui'
import '@complejo/ui/estilos.css'
import { ChartNoAxesCombined, ClipboardList, GraduationCap, History, House, Users } from 'lucide-react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Usuarios } from './Usuarios.tsx'

const ENLACES: Enlace[] = [
  { ruta: '', nombre: 'Inicio', Icono: House, grupo: 'Operación' },
  { ruta: 'registrar', nombre: 'Registrar', Icono: ClipboardList, grupo: 'Operación' },
  { ruta: 'cuentas', nombre: 'Cuentas', Icono: ChartNoAxesCombined, grupo: 'Operación' },
  { ruta: 'academias', nombre: 'Academias', Icono: GraduationCap, grupo: 'Operación' },
  { ruta: 'historial', nombre: 'Historial', Icono: History, grupo: 'Operación' },
  { ruta: 'usuarios', nombre: 'Usuarios', Icono: Users, grupo: 'Administración' },
]

function Pantalla() {
  const [nombre, detalle] = useRuta().split('/')
  const { hoy } = useSistema()
  switch (nombre) {
    case 'registrar': return <Registrar key={detalle ?? hoy} fechaInicial={detalle} />
    case 'academias': return <Academias puedeAdministrar />
    case 'cuentas': return <Cuentas />
    case 'historial': return <Historial />
    case 'usuarios': return <Usuarios />
    default: return <Inicio />
  }
}

const demo = import.meta.env.MODE === 'demo'
const proyecto = demo ? PROYECTO_DEMO : PROYECTO
const raiz = createRoot(document.getElementById('raiz') as HTMLElement)
raiz.render(
  <StrictMode>
    <ProveedorTema>
      {proyecto
        ? <Acceso conexion={conectar(proyecto, demo)} soloAdmin><Marco enlaces={ENLACES}><Pantalla /></Marco></Acceso>
        : <p className="p-10">Falta conectar el proyecto de Firebase (paquetes/datos/src/proyecto.ts).</p>}
    </ProveedorTema>
  </StrictMode>,
)
