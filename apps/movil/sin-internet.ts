import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'

// Crea sw.js: guarda en el celular los archivos de la app para que abra sin internet.
// Los datos no pasan por aquí; de eso se encargan Firestore y la cola de pendientes.
export function sinInternet(): Plugin {
  let carpeta = ''
  return {
    name: 'sin-internet',
    apply: 'build',
    configResolved(config) { carpeta = resolve(config.root, config.build.outDir) },
    closeBundle() {
      const archivos = readdirSync(carpeta, { recursive: true, withFileTypes: true })
        .filter((archivo) => archivo.isFile() && archivo.name !== 'sw.js')
        .map((archivo) => join(archivo.parentPath, archivo.name))
        .filter((ruta) => !/cyrillic|greek|vietnamese|actualizar/.test(ruta))
        .sort()
      const huella = createHash('sha256')
      for (const ruta of archivos) huella.update(ruta.slice(carpeta.length)).update(readFileSync(ruta))
      const rutas = archivos.map((ruta) => ruta.slice(carpeta.length).replaceAll('\\', '/').replace('/index.html', '/'))
      writeFileSync(join(carpeta, 'sw.js'), codigo(`app-${huella.digest('hex').slice(0, 12)}`, rutas))
    },
  }
}

const codigo = (version: string, rutas: string[]) => `const VERSION = '${version}'
const ARCHIVOS = ${JSON.stringify(rutas)}

// O se guarda la versión completa o no se cambia nada: así nunca queda a medias.
self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(VERSION)
    .then((copia) => copia.addAll(ARCHIVOS.map((ruta) => new Request(ruta, { cache: 'reload' }))))
    .then(() => self.skipWaiting()))
})

self.addEventListener('activate', (evento) => {
  evento.waitUntil(caches.keys()
    .then((nombres) => Promise.all(nombres.filter((nombre) => nombre !== VERSION).map((nombre) => caches.delete(nombre))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', (evento) => {
  const { request } = evento
  const { origin, pathname } = new URL(request.url)
  if (request.method !== 'GET' || origin !== location.origin || !ARCHIVOS.includes(pathname)) return
  evento.respondWith(caches.match(pathname).then((guardado) => guardado ?? fetch(request)))
})
`
