import { decidirEnvio, descontarPago, documentoDe, type EstadoActual, type Operacion, type OperacionCargo, type ValorOtro } from '@complejo/dominio'
import { doc, runTransaction, serverTimestamp, type DocumentData, type Firestore, type Transaction } from 'firebase/firestore'

export type ResultadoEnvio =
  // academia: la que cambió su deuda por este pago o esta deuda nueva
  | { tipo: 'enviado'; version: number; academia?: { id: string; version: number } }
  | { tipo: 'choque'; actual: EstadoActual }

type OperacionConVersion = Exclude<Operacion, OperacionCargo>

function leerEstado(operacion: OperacionConVersion, datos: DocumentData): EstadoActual {
  return {
    version: datos.version,
    operacionId: datos.operacionId,
    autorNombre: datos.autorNombre,
    valor: valorDe(operacion.tipo, datos),
  }
}

function valorDe(tipo: OperacionConVersion['tipo'], { yape, efectivo, observacion, academiaId = null, deuda }: DocumentData): EstadoActual['valor'] {
  switch (tipo) {
    case 'cierre': return { yape, efectivo }
    case 'otro': return { observacion, academiaId, yape, efectivo }
    case 'academia': return { deuda }
  }
}

// Como se guarda un otro ingreso: la academia solo aparece si es un pago suyo.
function camposDeOtro(fecha: string, { observacion, yape, efectivo, academiaId }: ValorOtro, descontado: number) {
  return { fecha, observacion, yape, efectivo, ...(academiaId && { academiaId, descontado }) }
}

const COLECCION = { cierre: 'cierres', otro: 'otros', academia: 'academias' } as const
const historialDeuda = (operacionId: string) => `${operacionId}-deuda`

// Guarda el cambio y su historial juntos, o no guarda nada.
export function enviarOperacion(db: Firestore, operacion: Operacion): Promise<ResultadoEnvio> {
  const firma = {
    autorUid: operacion.autorUid, autorNombre: operacion.autorNombre, actualizadoEn: serverTimestamp(),
  }
  const leerHistorial = async (transaccion: Transaction, id: string) => (await transaccion.get(doc(db, 'historial', id))).data()
  const leerAcademia = async (transaccion: Transaction, id: string) => {
    const datos = (await transaccion.get(doc(db, 'academias', id))).data()
    if (!datos) throw new Error('La academia no existe.')
    return datos
  }
  function escribirDeuda(transaccion: Transaction, id: string, datos: DocumentData, deuda: number, operacionId: string) {
    const version = datos.version + 1
    const anterior = { nombre: datos.nombre, deuda: datos.deuda, activa: datos.activa }
    const nuevo = { ...anterior, deuda }
    transaccion.set(doc(db, 'academias', id), { ...nuevo, version, operacionId, ...firma })
    transaccion.set(doc(db, 'historial', operacionId), { tipo: 'academia', documento: id, version, anterior, nuevo, ...firma })
    return { id, version }
  }

  return runTransaction(db, async (transaccion): Promise<ResultadoEnvio> => {
    const yaEnviada = await leerHistorial(transaccion, operacion.id)

    if (operacion.tipo === 'cargo') {
      const id = operacion.academiaId
      if (yaEnviada) return { tipo: 'enviado', version: yaEnviada.version, academia: { id, version: yaEnviada.version } }
      const datos = await leerAcademia(transaccion, id)
      const academia = escribirDeuda(transaccion, id, datos, datos.deuda + operacion.valor.suma, operacion.id)
      return { tipo: 'enviado', version: academia.version, academia }
    }

    const academiaId = operacion.tipo === 'otro' ? operacion.valor.academiaId ?? null : null
    if (yaEnviada) {
      const rebaja = academiaId ? await leerHistorial(transaccion, historialDeuda(operacion.id)) : undefined
      return {
        tipo: 'enviado', version: yaEnviada.version,
        ...(academiaId && rebaja && { academia: { id: academiaId, version: rebaja.version } }),
      }
    }

    const documento = documentoDe(operacion)
    const referencia = doc(db, COLECCION[operacion.tipo], documento)
    const datos = (await transaccion.get(referencia)).data()
    const actual = datos ? leerEstado(operacion, datos) : null
    const decision = decidirEnvio(operacion, actual)
    if (actual && decision === 'choque') return { tipo: 'choque', actual }
    if (actual && decision === 'ya-esta-igual') return { tipo: 'enviado', version: actual.version }

    if (operacion.tipo === 'academia') {
      const academia = escribirDeuda(transaccion, documento, datos ?? await leerAcademia(transaccion, documento), operacion.valor.deuda, operacion.id)
      return { tipo: 'enviado', version: academia.version }
    }

    const version = (actual?.version ?? 0) + 1
    let anterior: object | null
    let nuevo: object
    let academia: { id: string; version: number } | undefined
    if (operacion.tipo === 'cierre') {
      anterior = actual?.valor ?? null
      nuevo = operacion.valor
      const { fecha, campo } = operacion
      transaccion.set(referencia, { fecha, campo, ...nuevo, version, operacionId: operacion.id, ...firma })
    } else {
      const { fecha } = operacion
      const valor = { ...operacion.valor, academiaId }
      const previo = actual ? { ...actual.valor as ValorOtro, descontado: datos?.descontado ?? 0 } : null
      let descontado = 0
      if (academiaId) {
        // El pago y la deuda cambian juntos, con la deuda que haya en este momento.
        const datosAcademia = await leerAcademia(transaccion, academiaId)
        const pago = descontarPago(datosAcademia.deuda, previo, valor)
        descontado = pago.descontado
        if (pago.deuda !== datosAcademia.deuda) {
          academia = escribirDeuda(transaccion, academiaId, datosAcademia, pago.deuda, historialDeuda(operacion.id))
        }
      }
      anterior = previo ? camposDeOtro(datos?.fecha, previo, previo.descontado) : null
      nuevo = camposDeOtro(fecha, valor, descontado)
      transaccion.set(referencia, { ...nuevo, version, operacionId: operacion.id, ...firma })
    }
    transaccion.set(doc(db, 'historial', operacion.id), { tipo: operacion.tipo, documento, version, anterior, nuevo, ...firma })
    return { tipo: 'enviado', version, ...(academia && { academia }) }
  })
}
