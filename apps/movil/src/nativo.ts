// Lo único de la app que habla con Android; todo lo demás es igual que en la web.
import { App } from '@capacitor/app'
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'

export function prepararAndroid() {
  if (!Capacitor.isNativePlatform()) return

  // Botón "atrás": cierra la ventana abierta, vuelve a la pantalla anterior o sale al final.
  void App.addListener('backButton', ({ canGoBack }) => {
    if (document.querySelector('[role="dialog"]')) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    } else if (canGoBack) window.history.back()
    else void App.exitApp()
  })

  // La hora y la batería se ven claras u oscuras según el tema de la app.
  const pagina = document.documentElement
  const pintarBarras = () => {
    void SystemBars.setStyle({ style: pagina.classList.contains('dark') ? SystemBarsStyle.Dark : SystemBarsStyle.Light })
  }
  new MutationObserver(pintarBarras).observe(pagina, { attributeFilter: ['class'] })
  pintarBarras()
}
