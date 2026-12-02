import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  Phone,
  UserRound
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../lib/api'
import { rutaInicio } from '../lib/roles'

export function Registro() {
  const { usuario, registro } = useAuth()
  const navigate = useNavigate()
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [telefono, setTelefono] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to={rutaInicio(usuario.rol)} replace />

  const enviar = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    if (nombre.trim().length < 2) {
      setError('Escribe tu nombre completo.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      setError('El correo no tiene un formato válido.')
      return
    }

    if (!/^\d{10}$/.test(telefono.trim())) {
      setError('El teléfono debe tener exactamente 10 dígitos.')
      return
    }

    if (contrasena.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    if (contrasena !== confirmar) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setEnviando(true)
    try {
      const nuevo = await registro({
        nombre: nombre.trim(),
        correo: correo.trim(),
        telefono: telefono.trim(),
        contrasena
      })
      navigate(rutaInicio(nuevo.rol), { replace: true })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo crear la cuenta.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="auth-shell">
      <aside className="auth-brand">
        <Link to="/login" className="brand brand-light">
          <img src="/logo.svg" alt="" className="brand-logo" />
          <span className="brand-name">
            Carni<strong>Express</strong>
          </span>
        </Link>

        <div className="auth-brand-content">
          <span className="eyebrow">Crea tu cuenta en un minuto</span>
          <h1>
            Más que una carnicería, tu <em>aliado</em> en la cocina.
          </h1>
          <p>
            Registra tus datos una vez y compra por kilogramo con seguimiento de tu pedido
            y atención directa del repartidor.
          </p>

          <div className="auth-quote">
            <p>
              “Del mostrador a tu mesa, con la frescura y el peso exacto que pediste.”
            </p>
            <span>Equipo CarniExpress</span>
          </div>
        </div>

        <p className="auth-footnote">CarniExpress · Proyecto académico 2026</p>
      </aside>

      <main className="auth-panel">
        <div className="auth-card">
          <Link to="/login" className="back-link">
            <ArrowLeft size={16} /> Volver al inicio de sesión
          </Link>

          <header className="auth-header">
            <h2>Crear cuenta</h2>
            <p>Regístrate para comprar y seguir tus pedidos.</p>
          </header>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={enviar} className="form-stack">
            <label className="field">
              <span className="label">Nombre completo</span>
              <span className="input-with-icon">
                <UserRound size={18} />
                <input
                  className="input"
                  placeholder="Nombre y apellidos"
                  autoComplete="name"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </span>
            </label>

            <div className="form-grid">
              <label className="field">
                <span className="label">Correo electrónico</span>
                <span className="input-with-icon">
                  <Mail size={18} />
                  <input
                    type="email"
                    className="input"
                    placeholder="tucorreo@ejemplo.com"
                    autoComplete="email"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                  />
                </span>
              </label>

              <label className="field">
                <span className="label">Teléfono</span>
                <span className="input-with-icon">
                  <Phone size={18} />
                  <input
                    className="input"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10 dígitos"
                    autoComplete="tel"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
                  />
                </span>
              </label>
            </div>

            <div className="form-grid">
              <label className="field">
                <span className="label">Contraseña</span>
                <span className="input-with-icon">
                  <LockKeyhole size={18} />
                  <input
                    type={mostrar ? 'text' : 'password'}
                    className="input"
                    placeholder="Mínimo 8 caracteres"
                    autoComplete="new-password"
                    value={contrasena}
                    onChange={(e) => setContrasena(e.target.value)}
                  />
                  <button
                    type="button"
                    className="input-action"
                    onClick={() => setMostrar((v) => !v)}
                    aria-label={mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {mostrar ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>

              <label className="field">
                <span className="label">Confirmar contraseña</span>
                <span className="input-with-icon">
                  <LockKeyhole size={18} />
                  <input
                    type={mostrar ? 'text' : 'password'}
                    className="input"
                    placeholder="Repite la contraseña"
                    autoComplete="new-password"
                    value={confirmar}
                    onChange={(e) => setConfirmar(e.target.value)}
                  />
                </span>
              </label>
            </div>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={enviando}>
              {enviando ? (
                <>
                  <Loader2 size={18} className="spin" /> Creando cuenta…
                </>
              ) : (
                'Crear mi cuenta'
              )}
            </button>
          </form>

          <p className="auth-switch">
            ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
          </p>
        </div>
      </main>
    </div>
  )
}
