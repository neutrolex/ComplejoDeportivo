// Lo propio de la app instalada desde el navegador (iPhone). En el APK de Android no hace nada.
import { Capacitor } from '@capacitor/core'

export const esApk = Capacitor.isNativePlatform()

// Abierta desde su ícono, a pantalla completa.
export const estaInstalada = esApk
  || matchMedia('(display-mode: standalone)').matches
  || (navigator as { standalone?: boolean }).standalone === true

// Los iPad se presentan como Mac, pero tienen pantalla táctil.
const esIphone = !esApk && (/iPhone|iPad|iPod/.test(navigator.userAgent)
  || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))
export const faltaInstalar = esIphone && !estaInstalada

export function prepararIphone(alHaberVersionNueva: () => void) {
  if (esApk) return

  // La hora y la batería van sobre el mismo color de fondo que la app.
  const pagina = document.documentElement
  const pintarBarra = () => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', pagina.classList.contains('dark') ? '#071222' : '#dfe9f3')
  }
  new MutationObserver(pintarBarra).observe(pagina, { attributeFilter: ['class'] })
  pintarBarra()

  // Pide al celular que no borre los registros pendientes si le falta espacio.
  if (estaInstalada) void navigator.storage?.persist?.().catch(() => false)

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const habiaVersion = Boolean(navigator.serviceWorker.controller)
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habiaVersion) alHaberVersionNueva() })
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
    .then((registro) => {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registro.update().catch(() => undefined) // sin internet se intenta la próxima vez
      })
    })
    .catch((error: unknown) => console.error('No se pudo preparar la app para usarla sin internet', error))
}
