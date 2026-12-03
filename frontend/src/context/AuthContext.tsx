import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from 'react'
import { useNavigate } from 'react-router-dom'
import { api, guardarSesion, limpiarSesion, leerToken, leerUsuario } from '../lib/api'
import type { RegistroRequest, Usuario } from '../types'

interface AuthContextValue {
  usuario: Usuario | null
  cargando: boolean
  login: (correo: string, contrasena: string) => Promise<Usuario>
  registro: (datos: RegistroRequest) => Promise<Usuario>
  logout: () => Promise<void>
  actualizarPerfil: (nombre: string, telefono: string) => Promise<Usuario>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const USER_KEY = 'carniexpress.usuario'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() =>
    leerToken() ? leerUsuario() : null
  )
  const [cargando, setCargando] = useState(() => Boolean(leerToken()))
  const navigate = useNavigate()

  const guardarUsuario = useCallback((nuevo: Usuario | null) => {
    setUsuario(nuevo)
    if (nuevo) localStorage.setItem(USER_KEY, JSON.stringify(nuevo))
    else localStorage.removeItem(USER_KEY)
  }, [])

  useEffect(() => {
    if (!leerToken()) {
      setCargando(false)
      return
    }

    let activo = true

    api
      .perfil()
      .then((perfil) => {
        if (activo) guardarUsuario(perfil)
      })
      .catch(() => {
        if (activo) {
          limpiarSesion()
          guardarUsuario(null)
        }
      })
      .finally(() => {
        if (activo) setCargando(false)
      })

    return () => {
      activo = false
    }
  }, [guardarUsuario])

  useEffect(() => {
    const alExpirar = () => {
      limpiarSesion()
      guardarUsuario(null)
      navigate('/login', { replace: true })
    }

    window.addEventListener('carniexpress:sesion-expirada', alExpirar)
    return () => window.removeEventListener('carniexpress:sesion-expirada', alExpirar)
  }, [guardarUsuario, navigate])

  const login = useCallback(
    async (correo: string, contrasena: string) => {
      const sesion = await api.login(correo, contrasena)
      guardarSesion(sesion)
      guardarUsuario(sesion.usuario)
      return sesion.usuario
    },
    [guardarUsuario]
  )

  const registro = useCallback(
    async (datos: RegistroRequest) => {
      const sesion = await api.registro(datos)
      guardarSesion(sesion)
      guardarUsuario(sesion.usuario)
      return sesion.usuario
    },
    [guardarUsuario]
  )

  const logout = useCallback(async () => {
    try {
      await api.cerrarSesion()
    } catch {
      // El token pudo expirar; de todos modos cerramos la sesión local.
    }

    limpiarSesion()
    guardarUsuario(null)
    navigate('/login', { replace: true })
  }, [guardarUsuario, navigate])

  const actualizarPerfil = useCallback(
    async (nombre: string, telefono: string) => {
      const respuesta = await api.actualizarPerfil(nombre, telefono)
      guardarUsuario(respuesta.usuario)
      return respuesta.usuario
    },
    [guardarUsuario]
  )

  return (
    <AuthContext.Provider
      value={{ usuario, cargando, login, registro, logout, actualizarPerfil }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return contexto
}
