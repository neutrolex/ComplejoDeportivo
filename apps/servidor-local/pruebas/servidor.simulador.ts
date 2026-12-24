import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { correoInterno } from '@complejo/dominio'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { beforeAll, describe, expect, it } from 'vitest'
import { crearApp } from '../src/app.ts'
import { crearRespaldo, restaurarRespaldo } from '../src/respaldos/respaldo.ts'
import { ServicioUsuarios } from '../src/usuarios/servicio.ts'

// El simulador inicia sesión siempre en su proyecto por defecto (ver simulador.mjs).
const PROYECTO = 'demo-complejo'
const admin = initializeApp({ projectId: PROYECTO })
const auth = getAuth(admin)
const db = getFirestore(admin)
const usuarios = new ServicioUsuarios(auth, db)
const app = crearApp(auth, db)
const CLAVE = 'clave-segura'
let uidJefe = ''
let tokenJefe = ''
let tokenAna = ''

async function entrar(usuario: string, clave = CLAVE): Promise<string | null> {
  const respuesta = await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: correoInterno(usuario), password: clave, returnSecureToken: true }),
    },
  )
  return respuesta.ok ? ((await respuesta.json()) as { idToken: string }).idToken : null
}

function pedir(token: string | null, metodo = 'GET', ruta = '', cuerpo?: unknown, host = 'localhost:3000') {
  return app.request(`/api/usuarios${ruta}`, {
    method: metodo,
    headers: { host, ...(token && { authorization: `Bearer ${token}` }) },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  })
}

beforeAll(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROYECTO}/databases/(default)/documents`
  const cuentas = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${PROYECTO}/accounts`
  await Promise.all([fetch(base, { method: 'DELETE' }), fetch(cuentas, { method: 'DELETE' })])
  uidJefe = await usuarios.crear({ nombre: 'Jefe', usuario: 'jefe', clave: CLAVE, rol: 'admin' })
  await usuarios.crear({ nombre: 'Ana', usuario: 'ana', clave: CLAVE, rol: 'usuario' })
  tokenJefe = (await entrar('jefe')) ?? ''
  tokenAna = (await entrar('ana')) ?? ''
  expect([tokenJefe, tokenAna]).not.toContain('')
})

describe('acceso', () => {
  it('rechaza sin sesión, con sesión falsa, a usuarios comunes y otros nombres de host', async () => {
    expect((await pedir(null)).status).toBe(401)
    expect((await pedir('falso')).status).toBe(401)
    expect((await pedir(tokenAna)).status).toBe(403)
    expect((await pedir(tokenJefe, 'GET', '', undefined, 'malo.example')).status).toBe(403)
    expect((await pedir(tokenJefe)).status).toBe(200)
  })
})

describe('usuarios', () => {
  it('crea, rechaza repetidos y valida los datos', async () => {
    const nuevo = { nombre: 'Luis', usuario: 'Luis', clave: CLAVE, rol: 'usuario' }
    expect((await pedir(tokenJefe, 'POST', '', nuevo)).status).toBe(201)
    expect(await entrar('luis')).not.toBeNull()
    expect((await pedir(tokenJefe, 'POST', '', nuevo)).status).toBe(400)
    expect((await pedir(tokenJefe, 'POST', '', { ...nuevo, usuario: 'otro', clave: 'corta' })).status).toBe(400)
    expect((await pedir(tokenJefe, 'POST', '', { ...nuevo, usuario: 'otro', extra: 1 })).status).toBe(400)
  })

  it('al desactivar corta el acceso y al reactivar lo devuelve', async () => {
    const uid = await usuarios.crear({ nombre: 'Eva', usuario: 'eva', clave: CLAVE, rol: 'admin' })
    const tokenEva = await entrar('eva')
    expect((await pedir(tokenEva)).status).toBe(200)
    expect((await pedir(tokenJefe, 'PATCH', `/${uid}`, { activo: false })).status).toBe(204)
    expect((await pedir(tokenEva)).status).toBe(401)
    expect(await entrar('eva')).toBeNull()
    expect((await pedir(tokenJefe, 'PATCH', `/${uid}`, { activo: true })).status).toBe(204)
    expect(await entrar('eva')).not.toBeNull()
  })

  it('cambia la contraseña', async () => {
    const uid = await usuarios.crear({ nombre: 'Rosa', usuario: 'rosa', clave: CLAVE, rol: 'usuario' })
    expect((await pedir(tokenJefe, 'PUT', `/${uid}/clave`, { clave: 'otra-clave-1' })).status).toBe(204)
    expect(await entrar('rosa')).toBeNull()
    expect(await entrar('rosa', 'otra-clave-1')).not.toBeNull()
  })

  it('el administrador no puede quedarse fuera a sí mismo', async () => {
    expect((await pedir(tokenJefe, 'PATCH', `/${uidJefe}`, { activo: false })).status).toBe(400)
    expect((await pedir(tokenJefe, 'PATCH', `/${uidJefe}`, { rol: 'usuario' })).status).toBe(400)
  })
})

it('respalda, restaura en una base vacía y nunca pisa datos', async () => {
  const carpeta = await mkdtemp(join(tmpdir(), 'complejo-'))
  try {
    const cierre = { fecha: '2026-12-22', campo: 1, yape: 100, efectivo: 50, actualizadoEn: Timestamp.fromMillis(1_800_000_000_123) }
    await db.doc('cierres/2026-12-22_1').set(cierre)
    await db.doc('otros/o1').set({ fecha: '2026-12-22', observacion: 'Alquiler', yape: 5, efectivo: 0 })
    await db.doc('historial/h1').set({ anterior: null, nuevo: { yape: 100, efectivo: 50 } })
    const viejos = Array.from({ length: 31 }, (_, i) => `respaldo-2020-01-${String(i + 1).padStart(2, '0')}T00-00-00-000Z.json`)
    await Promise.all([...viejos, 'mis-notas.json'].map((nombre) => writeFile(join(carpeta, nombre), '{}')))

    const ruta = await crearRespaldo(db, carpeta)
    const archivos = await readdir(carpeta)
    expect(archivos.filter((nombre) => nombre.startsWith('respaldo-'))).toHaveLength(30)
    expect(archivos).toContain('mis-notas.json')
    expect(await readFile(ruta, 'utf8')).not.toContain(CLAVE)

    await expect(restaurarRespaldo(db, ruta)).rejects.toThrow(/ya tiene datos/)
    await Promise.all([db.doc('cierres/2026-12-22_1').delete(), db.doc('historial/h1').delete(), db.doc('otros/o1').delete()])
    expect(await restaurarRespaldo(db, ruta)).toBe(3)
    expect((await db.doc('otros/o1').get()).data()?.observacion).toBe('Alquiler')
    expect((await db.doc('cierres/2026-12-22_1').get()).data()).toEqual(cierre)
  } finally {
    await rm(carpeta, { recursive: true })
  }
})
