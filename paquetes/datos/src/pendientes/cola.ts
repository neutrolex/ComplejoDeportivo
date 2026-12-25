import { documentoDe, type Campo, type Centimos, type Fecha, type Montos, type Operacion, type ValorOtro } from '@complejo/dominio'
import { liveQuery } from 'dexie'
import type { AlmacenPendientes, Pendiente } from './almacen.ts'
import type { ResultadoEnvio } from './enviar.ts'

export interface AutorCola { uid: string; nombre: string }
type Enviar = (operacion: Operacion) => Promise<ResultadoEnvio>

// Cola de cambios de una persona. Primero guarda en el equipo y enseguida intenta enviar.
export class ColaPendientes {
  private readonly almacen: AlmacenPendientes
  private readonly autor: AutorCola
  private readonly enviar: Enviar
  private envioEnCurso: Promise<void> | null = null
  private repetir = false

  constructor(almacen: AlmacenPendientes, autor: AutorCola, enviar: Enviar) {
    this.almacen = almacen
    this.autor = autor
    this.enviar = enviar
  }

  listar(): Promise<Pendiente[]> {
    return this.almacen.pendientes.where('autorUid').equals(this.autor.uid).sortBy('creadoEn')
  }

  // Avisa cada vez que cambia la lista de pendientes.
  observar(avisar: (pendientes: Pendiente[]) => void): () => void {
    const suscripcion = liveQuery(() => this.listar()).subscribe(avisar)
    return () => suscripcion.unsubscribe()
  }

  registrarCierre(fecha: Fecha, campo: Campo, valor: Montos, versionBase: number): Promise<void> {
    return this.agregar({ ...this.nueva(versionBase), tipo: 'cierre', fecha, campo, valor })
  }

  // Sirve para agregar (id nuevo, versionBase 0), corregir y quitar (montos en cero).
  registrarOtro(otroId: string, fecha: Fecha, valor: ValorOtro, versionBase: number): Promise<void> {
    return this.agregar({ ...this.nueva(versionBase), tipo: 'otro', otroId, fecha, valor })
  }

  registrarDeuda(academiaId: string, deuda: Centimos, versionBase: number): Promise<void> {
    return this.agregar({ ...this.nueva(versionBase), tipo: 'academia', academiaId, valor: { deuda } })
  }

  // Suma una deuda nueva a lo que la academia ya debía.
  registrarCargo(academiaId: string, suma: Centimos): Promise<void> {
    return this.agregar({ ...this.nueva(0), tipo: 'cargo', academiaId, valor: { suma } })
  }

  // Tras un choque: mantener mi monto, aceptando que reemplaza al de la otra persona.
  async conservarMio(clave: string): Promise<void> {
    await this.almacen.pendientes.where('clave').equals(clave).modify((pendiente) => {
      if (pendiente.estado !== 'choque' || !pendiente.actual) return
      pendiente.operacion.versionBase = pendiente.actual.version
      pendiente.estado = 'en-espera'
      delete pendiente.actual
    })
  }

  async reintentar(clave: string): Promise<void> {
    await this.almacen.pendientes.where('clave').equals(clave)
      .and((pendiente) => pendiente.estado === 'rechazado').modify({ estado: 'en-espera' })
  }

  // Tras un choque o un rechazo: quedarse con lo que hay en la base.
  async descartar(clave: string): Promise<void> {
    await this.almacen.pendientes.where('clave').equals(clave)
      .and((pendiente) => pendiente.estado !== 'en-espera').delete()
  }

  // Se puede llamar cuantas veces haga falta: nunca hay dos envíos a la vez.
  procesar(): Promise<void> {
    if (this.envioEnCurso) {
      this.repetir = true
      return this.envioEnCurso
    }
    this.envioEnCurso = this.enviarTodo().finally(() => { this.envioEnCurso = null })
    return this.envioEnCurso
  }

  private nueva(versionBase: number) {
    return {
      id: crypto.randomUUID(), autorUid: this.autor.uid, autorNombre: this.autor.nombre,
      versionBase, reemplaza: [] as string[],
    }
  }

  private async agregar(operacion: Operacion): Promise<void> {
    const clave = `${this.autor.uid}/${operacion.tipo}/${documentoDe(operacion)}`
    await this.almacen.transaction('rw', this.almacen.pendientes, async () => {
      const previo = await this.almacen.pendientes.get(clave)
      if (previo) {
        // La anterior pudo llegar a la base sin que el equipo recibiera la respuesta.
        operacion.reemplaza = [...previo.operacion.reemplaza, previo.operacion.id]
        operacion.versionBase = previo.operacion.versionBase
      }
      // Una deuda corregida pasa al final: quien la escribió ya veía los pagos y deudas en espera.
      const ultimo = Math.max(0, ...(await this.listar()).map((pendiente) => pendiente.creadoEn))
      const alFinal = Math.max(Date.now(), ultimo + 1) // nunca dos iguales: el orden importa
      const creadoEn = operacion.tipo === 'academia' ? alFinal : previo?.creadoEn ?? alFinal
      await this.almacen.pendientes.put({ clave, autorUid: this.autor.uid, creadoEn, operacion, estado: 'en-espera' })
    })
  }

  private async enviarTodo(): Promise<void> {
    do {
      this.repetir = false
      for (const { clave } of await this.listar()) {
        // Se vuelve a leer: el envío anterior pudo ponerlo al día.
        const pendiente = await this.almacen.pendientes.get(clave)
        if (pendiente?.estado === 'en-espera' && !(await this.enviarUno(pendiente))) return
      }
    } while (this.repetir)
  }

  // Devuelve false si no hay conexión: no tiene sentido seguir con los demás.
  private async enviarUno({ clave, operacion }: Pendiente): Promise<boolean> {
    let resultado: ResultadoEnvio
    try {
      // Con el nombre actual: pudo cambiar mientras el registro esperaba.
      resultado = await this.enviar({ ...operacion, autorNombre: this.autor.nombre })
    } catch (error) {
      const codigo = (error as { code?: string }).code
      if (codigo !== 'permission-denied' && codigo !== 'invalid-argument') return false
      await this.siSigueIgual(clave, operacion.id, (pendiente) => { pendiente.estado = 'rechazado' })
      return true
    }

    await this.almacen.transaction('rw', this.almacen.pendientes, async () => {
      const guardado = await this.almacen.pendientes.get(clave)
      if (resultado.tipo === 'enviado' && resultado.academia) await this.ponerAlDia(resultado.academia)
      if (!guardado) return
      const esElMismo = guardado.operacion.id === operacion.id
      if (resultado.tipo === 'enviado') {
        if (esElMismo) await this.almacen.pendientes.delete(clave)
        else {
          // La persona corrigió el monto mientras se enviaba el anterior.
          guardado.operacion.versionBase = resultado.version
          await this.almacen.pendientes.put(guardado)
          this.repetir = true
        }
      } else if (esElMismo) {
        await this.almacen.pendientes.put({ ...guardado, estado: 'choque', actual: resultado.actual })
      }
    })
    return true
  }

  // Un pago o una deuda nueva propios subieron la versión de la academia: la corrección
  // de deuda que espera detrás ya los tenía en cuenta, y no debe chocar con ellos.
  private async ponerAlDia({ id, version }: { id: string; version: number }): Promise<void> {
    await this.almacen.pendientes.where('clave').equals(`${this.autor.uid}/academia/${id}`).modify(({ operacion }) => {
      if (operacion.versionBase === version - 1) operacion.versionBase = version
    })
  }

  private async siSigueIgual(clave: string, id: string, cambiar: (pendiente: Pendiente) => void): Promise<void> {
    await this.almacen.pendientes.where('clave').equals(clave)
      .and((pendiente) => pendiente.operacion.id === id).modify(cambiar)
  }
}
