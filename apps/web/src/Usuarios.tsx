import { mensajeDeError } from '@complejo/datos'
import { LARGO_MINIMO_CLAVE, type FichaUsuario, type Rol } from '@complejo/dominio'
import { Pagina, useSistema } from '@complejo/pantallas'
import { Avatar, Boton, cn, Confirmacion, Dialogo, Entrada, Indicador, Insignia, Opciones } from '@complejo/ui'
import { KeyRound, Pencil, Power, ShieldCheck, UserCheck, UserPlus, UserRound, UserX } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { pedir } from './api.ts'

interface Usuario extends FichaUsuario { uid: string }
type Abierto = { tipo: 'nuevo' } | { tipo: 'editar' | 'clave' | 'desactivar'; usuario: Usuario }

const ROLES = [{ valor: 'usuario', texto: 'Usuario' }, { valor: 'admin', texto: 'Administrador' }] as const

export function Usuarios() {
  const { conexion, sesion, avisar } = useSistema()
  const [usuarios, setUsuarios] = useState<Usuario[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [abierto, setAbierto] = useState<Abierto | null>(null)

  const activos = usuarios?.filter(({ activo }) => activo) ?? []

  const cargar = useCallback(async () => {
    try {
      setUsuarios(await pedir<Usuario[]>(conexion, 'GET', '/usuarios'))
      setError(null)
    } catch (fallo) {
      setError(mensajeDeError(fallo))
    }
  }, [conexion])
  useEffect(() => { void cargar() }, [cargar])

  async function terminar(aviso: string) {
    setAbierto(null)
    avisar(aviso)
    await cargar()
  }
  async function cambiarActivo(usuario: Usuario) {
    try {
      await pedir(conexion, 'PATCH', `/usuarios/${usuario.uid}`, { activo: !usuario.activo })
      await terminar(usuario.activo ? 'Usuario desactivado' : 'Usuario reactivado')
    } catch (fallo) {
      setAbierto(null)
      avisar(mensajeDeError(fallo))
    }
  }

  return (
    <Pagina
      titulo="Usuarios" detalle="Solo tú creas las cuentas y cambias las contraseñas, desde esta laptop."
      accion={<Boton onClick={() => setAbierto({ tipo: 'nuevo' })}><UserPlus aria-hidden />Crear usuario</Boton>}
    >
      {usuarios && (
        <div className="hidden grid-cols-3 gap-3 sm:grid">
          <Indicador Icono={ShieldCheck} tono="nota" nombre="Administradores" valor={activos.filter(({ rol }) => rol === 'admin').length} />
          <Indicador Icono={UserCheck} tono="bien" nombre="Usuarios activos" valor={activos.filter(({ rol }) => rol === 'usuario').length} />
          <Indicador Icono={UserX} tono="neutro" nombre="Desactivados" valor={usuarios.length - activos.length} />
        </div>
      )}
      {error && <p role="alert" className="rounded-[18px] border border-peligro bg-superficie px-4 py-3 text-peligro">{error}</p>}
      {!error && !usuarios && <p className="py-10 text-center text-suave">Cargando usuarios…</p>}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
        {usuarios?.map((usuario) => (
          <li key={usuario.uid} className={cn('vidrio flex flex-col gap-3 rounded-3xl p-5', !usuario.activo && 'opacity-70')}>
            <div className="flex items-center gap-3">
              <Avatar nombre={usuario.nombre} className="size-12" />
              <div className="min-w-0"><p className="truncate font-bold">{usuario.nombre}</p><p className="truncate text-sm text-suave">Entra como {usuario.usuario}</p></div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {usuario.rol === 'admin'
                ? <Insignia tono="nota"><ShieldCheck aria-hidden />Administrador</Insignia>
                : <Insignia tono="neutro"><UserRound aria-hidden />Usuario</Insignia>}
              {usuario.activo ? <Insignia tono="bien">Activo</Insignia> : <Insignia tono="neutro">Desactivado</Insignia>}
              {usuario.uid === sesion.uid && <Insignia tono="neutro">Tú</Insignia>}
            </div>
            <div className="mt-auto grid grid-cols-2 gap-1 border-t border-borde pt-3">
              <Boton variante="fantasma" tamano="pequeno" onClick={() => setAbierto({ tipo: 'editar', usuario })}><Pencil aria-hidden />Editar</Boton>
              <Boton variante="fantasma" tamano="pequeno" onClick={() => setAbierto({ tipo: 'clave', usuario })}><KeyRound aria-hidden />Contraseña</Boton>
              {usuario.uid !== sesion.uid && (
                <Boton
                  variante="fantasma" tamano="pequeno" className="col-span-2"
                  onClick={() => (usuario.activo ? setAbierto({ tipo: 'desactivar', usuario }) : void cambiarActivo(usuario))}
                >
                  <Power aria-hidden />{usuario.activo ? 'Desactivar' : 'Reactivar'}
                </Boton>
              )}
            </div>
          </li>
        ))}
      </ul>

      <Dialogo abierto={abierto?.tipo === 'nuevo'} titulo="Crear usuario" alCerrar={() => setAbierto(null)}>
        <Formulario alTerminar={() => terminar('Usuario creado')} />
      </Dialogo>
      <Dialogo abierto={abierto?.tipo === 'editar'} titulo="Editar usuario" alCerrar={() => setAbierto(null)}>
        {abierto?.tipo === 'editar' && <Formulario usuario={abierto.usuario} esPropio={abierto.usuario.uid === sesion.uid} alTerminar={() => terminar('Usuario guardado')} />}
      </Dialogo>
      <Dialogo
        abierto={abierto?.tipo === 'clave'} titulo="Cambiar contraseña" alCerrar={() => setAbierto(null)}
        detalle="Tendrá que volver a entrar con la contraseña nueva. Si perdió el celular, desactiva la cuenta."
      >
        {abierto?.tipo === 'clave' && <CambiarClave usuario={abierto.usuario} alTerminar={() => terminar('Contraseña cambiada')} />}
      </Dialogo>
      <Confirmacion
        abierto={abierto?.tipo === 'desactivar'} peligro textoConfirmar="Desactivar"
        titulo={abierto?.tipo === 'desactivar' ? `Desactivar a ${abierto.usuario.nombre}` : ''}
        detalle="Dejará de tener acceso de inmediato. Lo que registró se conserva y puedes reactivarlo cuando quieras."
        alCancelar={() => setAbierto(null)}
        alConfirmar={() => { if (abierto?.tipo === 'desactivar') void cambiarActivo(abierto.usuario) }}
      />
    </Pagina>
  )
}

function useEnvio(alTerminar: () => Promise<void>) {
  const [error, setError] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  async function enviar(evento: FormEvent, accion: () => Promise<unknown>) {
    evento.preventDefault()
    setOcupado(true)
    setError(null)
    try {
      await accion()
      await alTerminar()
    } catch (fallo) {
      setError(mensajeDeError(fallo))
      setOcupado(false)
    }
  }
  return { error, ocupado, enviar }
}

function Formulario({ usuario, esPropio = false, alTerminar }: { usuario?: Usuario; esPropio?: boolean; alTerminar: () => Promise<void> }) {
  const { conexion } = useSistema()
  const { error, ocupado, enviar } = useEnvio(alTerminar)
  const [nombre, setNombre] = useState(usuario?.nombre ?? '')
  const [cuenta, setCuenta] = useState('')
  const [clave, setClave] = useState('')
  const [rol, setRol] = useState<Rol>(usuario?.rol ?? 'usuario')

  return (
    <form
      className="grid gap-4"
      onSubmit={(evento) => void enviar(evento, () => usuario
        ? pedir(conexion, 'PATCH', `/usuarios/${usuario.uid}`, { nombre, rol })
        : pedir(conexion, 'POST', '/usuarios', { nombre, usuario: cuenta, clave, rol }))}
    >
      <Entrada etiqueta="Nombre" value={nombre} maxLength={60} required onChange={(e) => setNombre(e.target.value)} />
      {!usuario && <>
        <Entrada etiqueta="Usuario para entrar" value={cuenta} autoCapitalize="none" autoComplete="off" spellCheck={false} required onChange={(e) => setCuenta(e.target.value)} ayuda="Sin espacios ni tildes, por ejemplo juan.perez" />
        <Entrada etiqueta="Contraseña" type="password" value={clave} autoComplete="new-password" minLength={LARGO_MINIMO_CLAVE} required onChange={(e) => setClave(e.target.value)} ayuda={`Mínimo ${LARGO_MINIMO_CLAVE} caracteres`} />
      </>}
      {!esPropio && <Opciones nombre="Rol" opciones={ROLES} valor={rol} alCambiar={setRol} />}
      {error && <p role="alert" className="text-peligro">{error}</p>}
      <Boton type="submit" className="mt-2 justify-self-end" disabled={ocupado}>{usuario ? 'Guardar' : 'Crear usuario'}</Boton>
    </form>
  )
}

function CambiarClave({ usuario, alTerminar }: { usuario: Usuario; alTerminar: () => Promise<void> }) {
  const { conexion } = useSistema()
  const { error, ocupado, enviar } = useEnvio(alTerminar)
  const [clave, setClave] = useState('')
  return (
    <form className="grid gap-4" onSubmit={(evento) => void enviar(evento, () => pedir(conexion, 'PUT', `/usuarios/${usuario.uid}/clave`, { clave }))}>
      <Entrada etiqueta={`Contraseña nueva de ${usuario.nombre}`} type="password" value={clave} autoComplete="new-password" minLength={LARGO_MINIMO_CLAVE} required onChange={(e) => setClave(e.target.value)} ayuda={`Mínimo ${LARGO_MINIMO_CLAVE} caracteres`} />
      {error && <p role="alert" className="text-peligro">{error}</p>}
      <Boton type="submit" className="justify-self-end" disabled={ocupado}>Cambiar contraseña</Boton>
    </form>
  )
}
