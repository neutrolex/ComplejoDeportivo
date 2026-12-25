// Escrito a la antigua a propósito: tiene que funcionar justo en los iPhone que no pueden abrir la app.
// La app necesita iOS 16.4 o más nuevo.
if (/iPhone|iPad|iPod/.test(navigator.userAgent) && !(window.CSS && CSS.registerProperty)) {
  location.replace('/actualizar-iphone.html')
}
