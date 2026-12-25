import { Boton, Marca } from '@complejo/ui'
import { Share, SquarePlus } from 'lucide-react'

// Lo que ve quien abre el enlace en un iPhone. Instalada, la app guarda los pendientes
// de forma segura; en una pestaña, Safari puede borrarlos si pasan días sin abrirla.
export function Instalar({ alSeguir }: { alSeguir: () => void }) {
  return (
    <main className="relative grid min-h-dvh place-items-center px-4 py-6">
      <div className="ambiente ambiente-entrada" aria-hidden />
      <section className="vidrio grid w-full max-w-[460px] gap-5 rounded-[28px] px-6 py-8">
        <Marca className="size-20" />
        <div>
          <h1 className="titular text-[26px] leading-tight">Instala la app en tu iPhone</h1>
          <p className="mt-2 text-secundario">Solo se hace una vez. Tienes que estar en <strong>Safari</strong>.</p>
        </div>
        <ol className="grid gap-4">
          <Paso numero={1}>
            Toca <strong>Compartir</strong> <Share aria-hidden className="inline size-5 align-text-bottom text-acento" />.
            Si no lo ves, toca primero los tres puntos <strong>•••</strong>.
          </Paso>
          <Paso numero={2}>
            Baja y toca <strong>Agregar a inicio</strong> <SquarePlus aria-hidden className="inline size-5 align-text-bottom text-acento" />.
            Si no aparece, toca <strong>Ver más</strong>.
          </Paso>
          <Paso numero={3}>Si sale <strong>Abrir como app web</strong>, déjalo activado. Toca <strong>Agregar</strong>.</Paso>
          <Paso numero={4}>Abre <strong>Complejo</strong> desde su ícono y entra con tu usuario.</Paso>
        </ol>
        <Boton variante="borde" onClick={alSeguir}>Seguir sin instalar</Boton>
      </section>
    </main>
  )
}

function Paso({ numero, children }: { numero: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden className="cifra grid size-8 shrink-0 place-items-center rounded-full bg-acento/18 font-bold text-acento">{numero}</span>
      <p className="pt-1">{children}</p>
    </li>
  )
}
