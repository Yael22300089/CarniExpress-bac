import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { rutaInicio } from '../lib/roles'
import type { Rol } from '../types'
import { CargandoPantalla } from './CargandoPantalla'

interface Props {
  children: ReactNode
  roles?: Rol[]
}

export function RutaProtegida({ children, roles }: Props) {
  const { usuario, cargando } = useAuth()
  const location = useLocation()

  if (cargando) return <CargandoPantalla />

  if (!usuario) {
    return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  }

  if (roles && !roles.includes(usuario.rol)) {
    return <Navigate to={rutaInicio(usuario.rol)} replace />
  }

  return <>{children}</>
}
