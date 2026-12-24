import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'

export type Tema = 'claro' | 'oscuro'

const ContextoTema = createContext<{ tema: Tema; alternarTema: () => void } | null>(null)

function temaInicial(): Tema {
  try {
    const guardado = localStorage.getItem('tema')
    if (guardado === 'oscuro' || guardado === 'claro') return guardado
  } catch {
    // Sin almacenamiento disponible se usa la preferencia del equipo.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'
}

export function ProveedorTema({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(temaInicial)

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'oscuro')
    try {
      localStorage.setItem('tema', tema)
    } catch {
      // El cambio sigue funcionando hasta cerrar la página.
    }
  }, [tema])

  const alternarTema = () => setTema((actual) => (actual === 'oscuro' ? 'claro' : 'oscuro'))
  return <ContextoTema value={{ tema, alternarTema }}>{children}</ContextoTema>
}

export function useTema() {
  const contexto = useContext(ContextoTema)
  if (!contexto) throw new Error('useTema debe usarse dentro de <ProveedorTema>.')
  return contexto
}
