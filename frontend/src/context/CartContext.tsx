import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from 'react'
import { useAuth } from './AuthContext'
import { ApiError, api } from '../lib/api'

interface CartContextValue {
  totalProductos: number
  refrescar: () => Promise<void>
  fijarTotal: (total: number) => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth()
  const [totalProductos, setTotalProductos] = useState(0)

  const refrescar = useCallback(async () => {
    if (!usuario || usuario.rol !== 'CLIENTE') {
      setTotalProductos(0)
      return
    }

    try {
      const respuesta = await api.indicadorCarrito()
      setTotalProductos(respuesta.totalProductos)
    } catch (e) {
      // Un 401 ya dispara el cierre de sesión global; el resto se ignora en segundo plano.
      if (!(e instanceof ApiError)) setTotalProductos(0)
    }
  }, [usuario])

  useEffect(() => {
    void refrescar()
  }, [refrescar])

  return (
    <CartContext.Provider
      value={{ totalProductos, refrescar, fijarTotal: setTotalProductos }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const contexto = useContext(CartContext)
  if (!contexto) throw new Error('useCart debe usarse dentro de CartProvider')
  return contexto
}
