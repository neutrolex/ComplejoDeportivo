import { borrarCopiaLocal, entrar, mensajeDeError, observarSesion, salir, type Conexion, type EstadoSesion } from '@complejo/datos'
import { Boton, duracion, Entrada, gsap, Marca, useGSAP } from '@complejo/ui'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { BotonTema } from './Navegacion.tsx'
import { ProveedorSistema } from './Sistema.tsx'

const HAY_COPIA = 'hay-copia-local'
const AVISO = 'aviso-al-entrar'

// Muestra el sistema solo a quien inició sesión. soloAdmin: para la web de la laptop.
// borrarCopiaAlSalir: para la app. Un celular sin sesión no debe quedarse con los montos.
export function Acceso({ conexion, soloAdmin = false, borrarCopiaAlSalir = false, children }: {
  conexion: Conexion; soloAdmin?: boolean; borrarCopiaAlSalir?: boolean; children: ReactNode
}) {
  const [estado, setEstado] = useState<EstadoSesion | null>(null)
  const [aviso, setAviso] = useState(() => sessionStorage.getItem(AVISO))

  useEffect(() => observarSesion(conexion, setEstado, (error) => setAviso(mensajeDeError(error))), [conexion])
  useEffect(() => {
    if (estado?.tipo === 'desactivada') {
      setAviso('Esta cuenta está desactivada. Habla con el administrador.')
      void salir(conexion)
    } else if (soloAdmin && estado?.tipo === 'activa' && estado.sesion.rol !== 'admin') {
      setAviso('Esta web es solo para el administrador. Usa la app en tu celular.')
      void salir(conexion)
    }
  }, [estado, conexion, soloAdmin])

  useEffect(() => {
    if (!borrarCopiaAlSalir) return
    if (estado?.tipo === 'activa') {
      localStorage.setItem(HAY_COPIA, 'si')
      sessionStorage.removeItem(AVISO)
    } else if (estado?.tipo === 'sin-entrar' && localStorage.getItem(HAY_COPIA)) {
      if (aviso) sessionStorage.setItem(AVISO, aviso) // para que se siga viendo tras recargar
      void borrarCopiaLocal(conexion)
        .then(() => { localStorage.removeItem(HAY_COPIA); window.location.replace('#/'); window.location.reload() })
        .catch((error: unknown) => console.error('No se pudo borrar la copia local', error))
    }
  }, [estado, aviso, conexion, borrarCopiaAlSalir])

  if (!estado) {
    return (
      <div className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center text-secundario">
        <div className="ambiente" aria-hidden />
        <Marca className="size-14 motion-safe:animate-pulse" /><p>{aviso ?? 'Abriendo el sistema…'}</p>
      </div>
    )
  }
  if (estado.tipo !== 'activa' || (soloAdmin && estado.sesion.rol !== 'admin')) {
    return <Entrar conexion={conexion} aviso={aviso} alIntentar={() => setAviso(null)} />
  }
  return <ProveedorSistema key={estado.sesion.uid} conexion={conexion} sesion={estado.sesion}>{children}</ProveedorSistema>
}

function Entrar({ conexion, aviso, alIntentar }: { conexion: Conexion; aviso: string | null; alIntentar: () => void }) {
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pagina = useRef<HTMLElement>(null)

  useGSAP(() => {
    gsap.from('[data-entrada]', { y: 8, opacity: 0, duration: duracion(0.35), ease: 'power3.out', stagger: duracion(0.05) })
    // Luces de la cancha que flotan detrás del vidrio.
    if (duracion(1) > 0) gsap.to('[data-luz]', { x: (i) => (i ? -30 : 40), y: (i) => (i ? -24 : 20), duration: 9, ease: 'sine.inOut', repeat: -1, yoyo: true })
  }, { scope: pagina })

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    alIntentar()
    setError(null)
    setOcupado(true)
    try {
      await entrar(conexion, usuario, clave)
    } catch (fallo) {
      setError(mensajeDeError(fallo))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <main ref={pagina} className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-6">
      <div className="ambiente ambiente-entrada" aria-hidden />
      <span data-luz aria-hidden className="absolute left-[18%] top-[12%] size-72 rounded-full bg-nota/25 blur-3xl" />
      <span data-luz aria-hidden className="absolute bottom-[10%] right-[14%] size-80 rounded-full bg-acento/18 blur-3xl" />
      <BotonTema className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))]" />
      <form onSubmit={(evento) => void enviar(evento)} className="vidrio relative grid w-full max-w-[460px] gap-4 rounded-[28px] px-6 py-8">
        <div data-entrada className="grid justify-items-center gap-3 text-center">
          <Marca className="size-24" />
          <p><span className="titular block text-[26px] leading-none">Complejo Deportivo</span>
            <span className="mt-2 block text-sm text-secundario">Cierres por campo y academias</span></p>
        </div>
        <h1 data-entrada className="mt-3 text-[28px] font-semibold leading-tight">Entrar</h1>
        {(error ?? aviso) && <p role="alert" className="rounded-[18px] border border-peligro bg-peligro/8 px-4 py-3 text-peligro">{error ?? aviso}</p>}
        <div data-entrada><Entrada etiqueta="Usuario" value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} required /></div>
        <div data-entrada><Entrada etiqueta="Contraseña" type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="current-password" required /></div>
        <Boton type="submit" className="min-h-[46px]" disabled={ocupado}>{ocupado ? 'Entrando…' : 'Entrar'}</Boton>
        <p data-entrada className="text-sm text-secundario">¿Olvidaste tu contraseña? Pide al administrador que te ponga una nueva.</p>
      </form>
    </main>
  )
}
