import {
  abrirAlmacen, ColaPendientes, enviarOperacion, mensajeDeError, observarAcademias, observarCierres,
  observarHistorial, observarOtros, refrescar, type Conexion, type LineaHistorial, type Pendiente, type Sesion,
} from '@complejo/datos'
import {
  aplicarCierresPendientes, aplicarOtrosYDeudasPendientes, claveCierre, documentoDe, formatearSoles, jornadaDe,
  mesesAtras,
  type Academia, type Campo, type Centimos, type Cierre, type Fecha, type Ingreso, type Montos, type OtroIngreso,
} from '@complejo/dominio'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

// Lo que se está escribiendo y todavía no se guarda.
export interface Borrador { yape: string; efectivo: string; versionBase: number }
export interface CierreNuevo { fecha: Fecha; campo: Campo; montos: Montos; versionBase: number }

interface Sistema {
  conexion: Conexion
  sesion: Sesion
  esAdmin: boolean
  hoy: Fecha
  enLinea: boolean
  actualizado: Date | null
  cargando: boolean
  cierres: Cierre[] // lo de los campos
  ingresos: Ingreso[] // los cierres y los otros ingresos: con esto se calculan los totales
  academias: Academia[]
  historial: LineaHistorial[]
  pendientes: Pendiente[]
  cubiertoDesde: Fecha // hay datos cargados desde este día
  avisos: { id: string; texto: string }[]
  borradores: Record<string, Borrador>
  editarBorrador: (clave: string, borrador: Borrador | null) => void
  guardarCierres: (nuevos: CierreNuevo[]) => Promise<void>
  guardarOtro: (otro: OtroIngreso) => Promise<void>
  guardarDeuda: (academia: Academia, deuda: Centimos) => Promise<void>
  agregarDeuda: (academiaId: string, suma: Centimos) => Promise<void>
  resolver: (clave: string, opcion: 'mio' | 'descartar' | 'reintentar') => Promise<void>
  actualizar: () => Promise<void>
  cargarDesde: (fecha: Fecha) => void
  avisar: (texto: string) => void
}

const Contexto = createContext<Sistema | null>(null)
export function useSistema(): Sistema {
  const sistema = useContext(Contexto)
  if (!sistema) throw new Error('useSistema debe usarse dentro de <ProveedorSistema>.')
  return sistema
}

const almacen = abrirAlmacen()
const CLAVE_ACTUALIZADO = 'ultima-actualizacion'

function leerActualizado(): Date | null {
  const guardado = localStorage.getItem(CLAVE_ACTUALIZADO)
  return guardado ? new Date(guardado) : null
}

export function ProveedorSistema({ conexion, sesion, children }: {
  conexion: Conexion; sesion: Sesion; children: ReactNode
}) {
  const { db } = conexion
  const [hoy, setHoy] = useState(() => jornadaDe(new Date()))
  const [desde, setDesde] = useState(() => mesesAtras(hoy, 1))
  const [cubiertoDesde, setCubierto] = useState(hoy)
  const [cierresBase, setCierres] = useState<Cierre[]>([])
  const [otrosBase, setOtros] = useState<OtroIngreso[]>([])
  const [academiasBase, setAcademias] = useState<Academia[]>([])
  const [historial, setHistorial] = useState<LineaHistorial[]>([])
  const [pendientes, setPendientes] = useState<Pendiente[]>([])
  const [borradores, setBorradores] = useState<Record<string, Borrador>>({})
  const [avisos, setAvisos] = useState<Sistema['avisos']>([])
  const [cargando, setCargando] = useState(true)
  const [sinConfirmar, setSinConfirmar] = useState(false)
  const [red, setRed] = useState(navigator.onLine)
  const [actualizado, setActualizado] = useState(leerActualizado)

  const avisar = useCallback((texto: string) => {
    const id = crypto.randomUUID()
    setAvisos((lista) => [...lista.slice(-2), { id, texto }])
    setTimeout(() => setAvisos((lista) => lista.filter((aviso) => aviso.id !== id)), 5000)
  }, [])
  const alFallar = useCallback((error: Error) => avisar(mensajeDeError(error)), [avisar])

  // Al abrir solo se leen dos meses, para no gastar las lecturas gratis de Firebase.
  // Las pantallas piden más atrás cuando alguien lo quiere ver.
  const cargarDesde = useCallback((fecha: Fecha) => setDesde((actual) => (fecha < actual ? fecha : actual)), [])

  const cola = useMemo(
    () => new ColaPendientes(almacen, { uid: sesion.uid, nombre: sesion.nombre }, (op) => enviarOperacion(db, op)),
    [db, sesion.uid, sesion.nombre],
  )

  // El día cambia solo si la app queda abierta de un día para otro.
  useEffect(() => {
    const reloj = setInterval(() => setHoy(jornadaDe(new Date())), 60_000)
    return () => clearInterval(reloj)
  }, [])

  useEffect(() => {
    let espera: ReturnType<typeof setTimeout> | undefined
    const dejar = observarCierres(db, desde, ({ datos, sinConfirmar: local }) => {
      setCierres(datos)
      clearTimeout(espera)
      if (local) {
        // Al abrir siempre llega primero la copia local; solo se avisa si se demora.
        espera = setTimeout(() => { setSinConfirmar(true); setCargando(false); setCubierto(desde) }, 3000)
        if (datos.length > 0) setCargando(false)
        return
      }
      const ahora = new Date()
      localStorage.setItem(CLAVE_ACTUALIZADO, ahora.toISOString())
      setActualizado(ahora)
      setSinConfirmar(false)
      setCargando(false)
      setCubierto(desde)
      void cola.procesar()
    }, alFallar)
    return () => { clearTimeout(espera); dejar() }
  }, [db, desde, cola, alFallar])

  useEffect(() => observarOtros(db, desde, ({ datos }) => setOtros(datos), alFallar), [db, desde, alFallar])
  useEffect(() => observarAcademias(db, ({ datos }) => setAcademias(datos), alFallar), [db, alFallar])

  // El historial también sirve para avisar de lo que registran los demás.
  const vistas = useRef<Set<string> | null>(null)
  const nombres = useRef(new Map<string, string>())
  nombres.current = new Map(academiasBase.map(({ id, nombre }) => [id, nombre]))
  useEffect(() => observarHistorial(db, 60, ({ datos, sinConfirmar: local }) => {
    setHistorial(datos)
    if (local) return
    for (const linea of vistas.current ? datos : []) {
      if (!vistas.current?.has(linea.id) && linea.autorUid !== sesion.uid) {
        avisar(`${linea.autorNombre}: ${describirCambio(linea, nombres.current)}`)
      }
    }
    vistas.current = new Set(datos.map(({ id }) => id))
  }, alFallar), [db, sesion.uid, avisar, alFallar])

  useEffect(() => cola.observar(setPendientes), [cola])
  useEffect(() => {
    const intentar = () => { setRed(navigator.onLine); void cola.procesar() }
    window.addEventListener('online', intentar)
    window.addEventListener('offline', intentar)
    document.addEventListener('visibilitychange', intentar)
    const reintento = setInterval(intentar, 30_000)
    intentar()
    return () => {
      window.removeEventListener('online', intentar)
      window.removeEventListener('offline', intentar)
      document.removeEventListener('visibilitychange', intentar)
      clearInterval(reintento)
    }
  }, [cola])

  const enEspera = useMemo(
    // Lo que ya aparece en el historial llegó a la base: sumarlo otra vez lo mostraría doble.
    () => pendientes.filter(({ estado }) => estado === 'en-espera').map(({ operacion }) => operacion)
      .filter(({ id }) => !historial.some((linea) => linea.id === id)),
    [pendientes, historial],
  )
  const cierres = useMemo(() => aplicarCierresPendientes(cierresBase, enEspera), [cierresBase, enEspera])
  const { otros, academias } = useMemo(() => aplicarOtrosYDeudasPendientes(otrosBase, academiasBase, enEspera), [otrosBase, academiasBase, enEspera])
  const ingresos = useMemo((): Ingreso[] => [...cierres, ...otros], [cierres, otros])

  const sistema: Sistema = {
    conexion, sesion, hoy, cubiertoDesde, cargarDesde, actualizado, cargando, cierres, ingresos, academias, historial, pendientes, avisos, borradores, avisar,
    esAdmin: sesion.rol === 'admin',
    enLinea: red && !sinConfirmar,
    editarBorrador: (clave, borrador) => setBorradores((actuales) => {
      const { [clave]: _anterior, ...otros } = actuales
      return borrador ? { ...otros, [clave]: borrador } : otros
    }),
    guardarCierres: async (nuevos) => {
      for (const { fecha, campo, montos, versionBase } of nuevos) {
        await cola.registrarCierre(fecha, campo, montos, versionBase)
      }
      void cola.procesar()
    },
    guardarOtro: async ({ id, fecha, observacion, academiaId, yape, efectivo, version }) => {
      await cola.registrarOtro(id, fecha, { observacion, academiaId, yape, efectivo }, version)
      void cola.procesar()
    },
    guardarDeuda: async (academia, deuda) => {
      await cola.registrarDeuda(academia.id, deuda, academia.version)
      void cola.procesar()
    },
    agregarDeuda: async (academiaId, suma) => {
      await cola.registrarCargo(academiaId, suma)
      void cola.procesar()
    },
    resolver: async (clave, opcion) => {
      if (opcion === 'mio') await cola.conservarMio(clave)
      else if (opcion === 'reintentar') await cola.reintentar(clave)
      else await cola.descartar(clave)
      void cola.procesar()
    },
    actualizar: async () => {
      await refrescar(conexion)
      await cola.procesar()
    },
  }
  return <Contexto value={sistema}>{children}</Contexto>
}

export function describirCambio(linea: LineaHistorial, nombres: ReadonlyMap<string, string>): string {
  if (linea.tipo === 'cierre') {
    const campo = linea.documento.split('_')[1]
    const total = Number(linea.nuevo.yape) + Number(linea.nuevo.efectivo)
    return `${linea.anterior ? 'corrigió' : 'registró'} Campo ${campo}, ${formatearSoles(total)}`
  }
  if (linea.tipo === 'otro') {
    const total = Number(linea.nuevo.yape) + Number(linea.nuevo.efectivo)
    const observacion = `“${String(linea.nuevo.observacion)}”`
    if (total === 0) return `quitó ${observacion}`
    return `${linea.anterior ? 'corrigió' : 'registró'} ${observacion}, ${formatearSoles(total)}`
  }
  const nombre = nombres.get(linea.documento) ?? String(linea.nuevo.nombre)
  if (!linea.anterior) return `agregó la academia ${nombre}`
  const [antes, ahora] = [Number(linea.anterior.deuda), Number(linea.nuevo.deuda)]
  if (antes !== ahora) return `${ahora > antes ? 'aumentó' : 'bajó'} la deuda de ${nombre} a ${formatearSoles(ahora)}`
  if (linea.anterior.activa !== linea.nuevo.activa) return `${linea.nuevo.activa ? 'reactivó' : 'desactivó'} ${nombre}`
  return `renombró ${String(linea.anterior.nombre)} como ${String(linea.nuevo.nombre)}`
}

export function otroPendiente(pendientes: readonly Pendiente[], id: string): boolean {
  return pendientes.some(({ estado, operacion }) => estado === 'en-espera' && operacion.tipo === 'otro' && operacion.otroId === id)
}

export function estaPendiente(pendientes: readonly Pendiente[], fecha: Fecha, campo: Campo): boolean {
  return pendientes.some(({ estado, operacion }) => (
    estado === 'en-espera' && operacion.tipo === 'cierre' && documentoDe(operacion) === claveCierre(fecha, campo)
  ))
}
