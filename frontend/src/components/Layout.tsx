import {
  Bike,
  ClipboardList,
  LogOut,
  ReceiptText,
  ShoppingCart,
  Store,
  UserRound
} from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { etiquetaRol, rutaInicio } from '../lib/roles'
import type { Rol } from '../types'

interface ItemNav {
  ruta: string
  etiqueta: string
  icono: typeof Store
}

function navegacion(rol: Rol): ItemNav[] {
  if (rol === 'CLIENTE') {
    return [
      { ruta: '/catalogo', etiqueta: 'Catálogo', icono: Store },
      { ruta: '/carrito', etiqueta: 'Carrito', icono: ShoppingCart },
      { ruta: '/pedidos', etiqueta: 'Pedidos', icono: ReceiptText },
      { ruta: '/perfil', etiqueta: 'Perfil', icono: UserRound }
    ]
  }

  if (rol === 'REPARTIDOR') {
    return [
      { ruta: '/entregas', etiqueta: 'Entregas', icono: Bike },
      { ruta: '/perfil', etiqueta: 'Perfil', icono: UserRound }
    ]
  }

  return [
    { ruta: '/panel', etiqueta: 'Panel', icono: ClipboardList },
    { ruta: '/perfil', etiqueta: 'Perfil', icono: UserRound }
  ]
}

export function Layout() {
  const { usuario, logout } = useAuth()
  const { totalProductos } = useCart()

  if (!usuario) return null

  const items = navegacion(usuario.rol)

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <NavLink to={rutaInicio(usuario.rol)} className="brand" aria-label="CarniExpress, inicio">
            <img src="/logo.svg" alt="" className="brand-logo" />
            <span className="brand-name">
              Carni<strong>Express</strong>
            </span>
          </NavLink>

          <nav className="desktop-nav" aria-label="Navegación principal">
            {items.map(({ ruta, etiqueta }) => (
              <NavLink
                key={ruta}
                to={ruta}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {etiqueta}
                {ruta === '/carrito' && totalProductos > 0 && (
                  <span className="nav-badge">{totalProductos}</span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="topbar-actions">
            <span className={`role-chip role-${usuario.rol.toLowerCase()}`}>
              {etiquetaRol(usuario.rol)}
            </span>
            <span className="topbar-user" title={usuario.correo}>
              {usuario.nombre}
            </span>
            <button
              type="button"
              className="icon-button"
              onClick={() => void logout()}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut size={19} />
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <div className="container">
          <Outlet />
        </div>
      </main>

      <nav className="bottom-nav" aria-label="Navegación móvil">
        {items.map(({ ruta, etiqueta, icono: Icono }) => (
          <NavLink
            key={ruta}
            to={ruta}
            className={({ isActive }) => `bottom-link${isActive ? ' active' : ''}`}
          >
            <Icono size={21} />
            <span>{etiqueta}</span>
            {ruta === '/carrito' && totalProductos > 0 && (
              <span className="nav-badge">{totalProductos}</span>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
