import { useState, type FormEvent } from 'react'
import { LogOut, Mail, Phone, Save, ShieldCheck, UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { ApiError } from '../lib/api'
import { etiquetaRol } from '../lib/roles'

export function Perfil() {
  const { usuario, actualizarPerfil, logout } = useAuth()
  const { mostrarToast } = useToast()
  const [nombre, setNombre] = useState(usuario?.nombre ?? '')
  const [telefono, setTelefono] = useState(usuario?.telefono ?? '')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  if (!usuario) return null

  const guardar = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    if (nombre.trim().length < 2) {
      setError('Escribe tu nombre completo.')
      return
    }

    if (!/^\d{10}$/.test(telefono.trim())) {
      setError('El teléfono debe tener exactamente 10 dígitos.')
      return
    }

    setGuardando(true)
    try {
      await actualizarPerfil(nombre.trim(), telefono.trim())
      mostrarToast('Perfil actualizado correctamente.', 'exito')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo actualizar el perfil.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <span className="eyebrow">Mi cuenta</span>
          <h1 className="page-title">Perfil</h1>
          <p className="page-sub">Actualiza tus datos de contacto para tus entregas.</p>
        </div>
      </header>

      <div className="profile-grid">
        <section className="card card-pad profile-summary">
          <div className="avatar">{usuario.nombre.charAt(0).toUpperCase()}</div>
          <h2>{usuario.nombre}</h2>
          <p>{usuario.correo}</p>
          <span className={`role-chip role-${usuario.rol.toLowerCase()}`}>
            {etiquetaRol(usuario.rol)}
          </span>

          <dl className="profile-data">
            <div>
              <dt>
                <Mail size={16} /> Correo
              </dt>
              <dd>{usuario.correo}</dd>
            </div>
            <div>
              <dt>
                <Phone size={16} /> Teléfono
              </dt>
              <dd>{usuario.telefono}</dd>
            </div>
            <div>
              <dt>
                <ShieldCheck size={16} /> Rol
              </dt>
              <dd>{etiquetaRol(usuario.rol)}</dd>
            </div>
          </dl>

          <button type="button" className="btn btn-ghost btn-block" onClick={() => void logout()}>
            <LogOut size={17} /> Cerrar sesión
          </button>
        </section>

        <section className="card card-pad">
          <div className="section-head">
            <div>
              <h2>Datos personales</h2>
              <p>El correo no se puede modificar desde aquí.</p>
            </div>
            <UserRound size={22} />
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={guardar} className="form-stack">
            <label className="field">
              <span className="label">Nombre completo</span>
              <input
                className="input"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                autoComplete="name"
              />
            </label>

            <label className="field">
              <span className="label">Correo electrónico</span>
              <input className="input" value={usuario.correo} disabled />
              <span className="help">El correo de tu cuenta no se puede cambiar.</span>
            </label>

            <label className="field">
              <span className="label">Teléfono de contacto</span>
              <input
                className="input"
                inputMode="numeric"
                maxLength={10}
                value={telefono}
                onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
                autoComplete="tel"
              />
              <span className="help">10 dígitos, sin espacios ni guiones.</span>
            </label>

            <button type="submit" className="btn btn-primary" disabled={guardando}>
              <Save size={17} /> {guardando ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
