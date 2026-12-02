import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  ShoppingBasket,
  Truck
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../lib/api'
import { rutaInicio } from '../lib/roles'
import type { Rol } from '../types'

const cuentasDemo: Array<{
  rol: string
  correo: string
  contrasena: string
  icono: typeof ShoppingBasket
  clase: string
}> = [
  {
    rol: 'Cliente',
    correo: 'cliente@carniexpress.com',
    contrasena: 'Cliente123',
    icono: ShoppingBasket,
    clase: 'demo-cliente'
  },
  {
    rol: 'Empleado',
    correo: 'empleado@carniexpress.com',
    contrasena: 'Empleado123',
    icono: ShieldCheck,
    clase: 'demo-empleado'
  },
  {
    rol: 'Repartidor',
    correo: 'repartidor@carniexpress.com',
    contrasena: 'Repartidor123',
    icono: Truck,
    clase: 'demo-repartidor'
  }
]

export function Login() {
  const { usuario, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [mostrarContrasena, setMostrarContrasena] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to={rutaInicio(usuario.rol)} replace />

  const enviar = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    if (!correo.trim() || !contrasena) {
      setError('Escribe tu correo y contraseña.')
      return
    }

    setEnviando(true)
    try {
      const autenticado = await login(correo.trim(), contrasena)
      const destino =
        (location.state as { desde?: string } | null)?.desde ?? rutaInicio(autenticado.rol)
      navigate(destino, { replace: true })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo iniciar sesión.')
    } finally {
      setEnviando(false)
    }
  }

  const usarDemo = (cuenta: (typeof cuentasDemo)[number]) => {
    setCorreo(cuenta.correo)
    setContrasena(cuenta.contrasena)
    setError('')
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
          <span className="eyebrow">Cortes frescos, entrega rápida</span>
          <h1>
            Tu carnicería de confianza, ahora <em>en línea</em>.
          </h1>
          <p>
            Pide por kilogramo, elige tu método de pago y sigue tu pedido en tiempo real
            hasta la puerta de tu casa.
          </p>

          <ul className="auth-benefits">
            <li>
              <ShieldCheck size={18} /> Compra segura con sesión protegida
            </li>
            <li>
              <Truck size={18} /> Seguimiento en 4 etapas
            </li>
            <li>
              <ShoppingBasket size={18} /> Cortes de res, pollo, cerdo y embutidos
            </li>
          </ul>
        </div>

        <p className="auth-footnote">CarniExpress · Proyecto académico 2026</p>
      </aside>

      <main className="auth-panel">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <img src="/logo.svg" alt="" />
            <span>
              Carni<strong>Express</strong>
            </span>
          </div>

          <header className="auth-header">
            <h2>Iniciar sesión</h2>
            <p>Entra para continuar con tu pedido.</p>
          </header>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={enviar} className="form-stack">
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
              <span className="label">Contraseña</span>
              <span className="input-with-icon">
                <LockKeyhole size={18} />
                <input
                  type={mostrarContrasena ? 'text' : 'password'}
                  className="input"
                  placeholder="Tu contraseña"
                  autoComplete="current-password"
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setMostrarContrasena((v) => !v)}
                  aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {mostrarContrasena ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={enviando}>
              {enviando ? (
                <>
                  <Loader2 size={18} className="spin" /> Entrando…
                </>
              ) : (
                'Entrar'
              )}
            </button>
          </form>

          <p className="auth-switch">
            ¿Aún no tienes cuenta? <Link to="/registro">Regístrate gratis</Link>
          </p>

          <section className="demo-section">
            <div className="demo-title">
              <span>Cuentas de demostración</span>
              <small>Haz clic para autocompletar</small>
            </div>
            <div className="demo-grid">
              {cuentasDemo.map((cuenta) => {
                const Icono = cuenta.icono
                return (
                  <button
                    key={cuenta.rol}
                    type="button"
                    className={`demo-card ${cuenta.clase}`}
                    onClick={() => usarDemo(cuenta)}
                  >
                    <Icono size={17} />
                    <span>{cuenta.rol}</span>
                  </button>
                )
              })}
            </div>
            <p className="demo-hint">
              La cuenta de administrador es <code>admin@carniexpress.com</code> /{' '}
              <code>Admin123</code>.
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
