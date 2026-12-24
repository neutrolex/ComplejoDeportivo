import { useSyncExternalStore } from 'react'

// La pantalla actual va en la dirección (#/registrar): así funciona el botón "atrás".
const leer = () => window.location.hash.replace(/^#\/?/, '')
function escuchar(avisar: () => void) {
  window.addEventListener('hashchange', avisar)
  return () => window.removeEventListener('hashchange', avisar)
}
export const useRuta = () => useSyncExternalStore(escuchar, leer)
export const irA = (ruta: string) => { window.location.hash = `/${ruta}` }
