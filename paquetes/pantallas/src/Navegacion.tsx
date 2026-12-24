import { Avatar, cn, Marca, usePildora, useTema } from '@complejo/ui'
import { LogOut, Moon, Sun, type LucideIcon } from 'lucide-react'

export interface Enlace { ruta: string; nombre: string; Icono: LucideIcon; grupo?: string }
interface Props { enlaces: readonly Enlace[]; actual: string }

const PILDORA = 'absolute left-0 top-0 rounded-2xl bg-acento/18 ring-1 ring-acento/35'

// Menú de vidrio a la izquierda: pantallas grandes.
export function MenuLateral({ enlaces, actual, nombre, rol, alSalir }: Props & { nombre: string; rol: string; alSalir: () => void }) {
  const lista = usePildora<HTMLElement>(actual)
  const grupos = [...new Set(enlaces.map(({ grupo }) => grupo ?? 'Principal'))]
  return (
    <aside className="vidrio-menu fixed inset-y-4 left-4 z-30 hidden w-[272px] flex-col gap-5 rounded-3xl p-4 lg:flex">
      <a href="#/" className="flex items-center gap-3 rounded-2xl px-1">
        <Marca className="size-14" />
        <span className="min-w-0">
          <span className="titular block text-[21px] leading-none">Complejo</span>
          <span className="mt-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-suave">Deportivo</span>
        </span>
      </a>

      <nav ref={lista} aria-label="Principal" className="relative -mx-1 flex-1 overflow-y-auto px-1 pt-0.5">
        <span data-pildora aria-hidden className={cn(PILDORA, 'shadow-[inset_3px_0_0_var(--acento)]')} />
        {grupos.map((grupo) => (
          <div key={grupo} className="mb-4">
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-suave">{grupo}</p>
            {enlaces.filter((enlace) => (enlace.grupo ?? 'Principal') === grupo).map(({ ruta, nombre: texto, Icono }) => {
              const activo = ruta === actual
              return (
                <a
                  key={ruta} href={`#/${ruta}`} aria-current={activo ? 'page' : undefined} data-activo={activo}
                  className={cn('group relative mb-0.5 flex min-h-11 items-center gap-3 rounded-2xl px-3 text-[15px] transition-colors', activo ? 'text-tinta' : 'text-secundario hover:bg-relieve/5 hover:text-tinta')}
                >
                  <Icono aria-hidden strokeWidth={1.8} className={cn('size-[18px] transition-transform group-hover:scale-110', activo && 'text-acento')} />{texto}
                </a>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-1 rounded-2xl border border-filo bg-relieve/5 p-2.5">
        <Avatar nombre={nombre} className="mr-1.5 size-9" />
        <span className="min-w-0 flex-1">
          <strong className="block truncate text-sm">{nombre}</strong><span className="block truncate text-xs text-suave">{rol}</span>
        </span>
        <BotonTema className="size-8" /><BotonSalir alSalir={alSalir} className="size-8" />
      </div>
    </aside>
  )
}

// Barra de vidrio con las pestañas: celulares.
export function BarraInferior({ enlaces, actual }: Props) {
  const lista = usePildora<HTMLElement>(actual)
  return (
    <nav
      ref={lista} aria-label="Principal"
      className="barra-inferior vidrio-menu fixed inset-x-3 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-30 flex rounded-3xl p-1.5 lg:hidden"
    >
      <span data-pildora aria-hidden className={PILDORA} />
      {enlaces.map(({ ruta, nombre, Icono }) => {
        const activo = ruta === actual
        return (
          <a
            key={ruta} href={`#/${ruta}`} aria-current={activo ? 'page' : undefined} data-activo={activo}
            className={cn('relative grid min-h-14 min-w-0 flex-1 content-center justify-items-center gap-1 rounded-2xl text-[11px] tracking-tight transition-colors max-[400px]:text-[10px] active:scale-95', activo ? 'font-bold text-acento' : 'font-medium text-secundario')}
          >
            <Icono aria-hidden className="size-[22px]" /><span className="max-w-full truncate">{nombre}</span>
          </a>
        )
      })}
    </nav>
  )
}

const BOTON = 'grid size-10 shrink-0 place-items-center rounded-xl'

export function BotonTema({ className }: { className?: string }) {
  const { tema, alternarTema } = useTema()
  const Icono = tema === 'oscuro' ? Sun : Moon
  return (
    <button type="button" onClick={alternarTema} aria-label={tema === 'oscuro' ? 'Usar tema claro' : 'Usar tema oscuro'} className={cn(BOTON, 'border border-filo bg-relieve/4 text-acento hover:bg-relieve/10', className)}>
      <Icono className="size-[18px]" />
    </button>
  )
}

export function BotonSalir({ alSalir, className }: { alSalir: () => void; className?: string }) {
  return (
    <button type="button" onClick={alSalir} aria-label="Cerrar sesión" className={cn(BOTON, 'text-suave hover:bg-peligro/15 hover:text-peligro', className)}>
      <LogOut className="size-[18px]" />
    </button>
  )
}
