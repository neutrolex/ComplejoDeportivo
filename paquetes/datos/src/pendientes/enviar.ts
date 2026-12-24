import { decidirEnvio, documentoDe, type EstadoActual, type Operacion } from '@complejo/dominio'
import { doc, runTransaction, serverTimestamp, type DocumentData, type Firestore } from 'firebase/firestore'

export type ResultadoEnvio =
  | { tipo: 'enviado'; version: number }
  | { tipo: 'choque'; actual: EstadoActual }

function leerEstado(operacion: Operacion, datos: DocumentData): EstadoActual {
  return {
    version: datos.version,
    operacionId: datos.operacionId,
    autorNombre: datos.autorNombre,
    valor: valorDe(operacion.tipo, datos),
  }
}

function valorDe(tipo: Operacion['tipo'], { yape, efectivo, observacion, deuda }: DocumentData): EstadoActual['valor'] {
  switch (tipo) {
    case 'cierre': return { yape, efectivo }
    case 'otro': return { observacion, yape, efectivo }
    case 'academia': return { deuda }
  }
}

const COLECCION = { cierre: 'cierres', otro: 'otros', academia: 'academias' } as const

// Guarda el cambio y su historial juntos, o no guarda nada.
export function enviarOperacion(db: Firestore, operacion: Operacion): Promise<ResultadoEnvio> {
  const documento = documentoDe(operacion)
  const referencia = doc(db, COLECCION[operacion.tipo], documento)
  const referenciaHistorial = doc(db, 'historial', operacion.id)

  return runTransaction(db, async (transaccion): Promise<ResultadoEnvio> => {
    const yaEnviada = await transaccion.get(referenciaHistorial)
    if (yaEnviada.exists()) return { tipo: 'enviado', version: yaEnviada.data().version }

    const datos = (await transaccion.get(referencia)).data()
    const actual = datos ? leerEstado(operacion, datos) : null
    const decision = decidirEnvio(operacion, actual)
    if (actual && decision === 'choque') return { tipo: 'choque', actual }
    if (actual && decision === 'ya-esta-igual') return { tipo: 'enviado', version: actual.version }

    const version = (actual?.version ?? 0) + 1
    const firma = {
      autorUid: operacion.autorUid, autorNombre: operacion.autorNombre, actualizadoEn: serverTimestamp(),
    }
    let anterior: object | null
    let nuevo: object
    if (operacion.tipo === 'cierre') {
      anterior = actual?.valor ?? null
      nuevo = operacion.valor
      const { fecha, campo } = operacion
      transaccion.set(referencia, { fecha, campo, ...nuevo, version, operacionId: operacion.id, ...firma })
    } else if (operacion.tipo === 'otro') {
      const { fecha } = operacion
      anterior = datos ? { fecha, ...actual?.valor } : null
      nuevo = { fecha, ...operacion.valor }
      transaccion.set(referencia, { ...nuevo, version, operacionId: operacion.id, ...firma })
    } else {
      if (!datos) throw new Error('La academia no existe.')
      anterior = { nombre: datos.nombre, deuda: datos.deuda, activa: datos.activa }
      nuevo = { ...anterior, deuda: operacion.valor.deuda }
      transaccion.set(referencia, { ...nuevo, version, operacionId: operacion.id, ...firma })
    }
    transaccion.set(referenciaHistorial, {
      tipo: operacion.tipo, documento, version, anterior, nuevo, ...firma,
    })
    return { tipo: 'enviado', version }
  })
}
