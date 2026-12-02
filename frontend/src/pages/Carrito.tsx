import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2
} from 'lucide-react'
import { CargandoBloque } from '../components/CargandoPantalla'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { ApiError, api } from '../lib/api'
import { formatearKg, formatearMoneda } from '../lib/format'
import type { Carrito as CarritoDto, CarritoItem } from '../types'

export function Carrito() {
  const { mostrarToast } = useToast()
  const { fijarTotal } = useCart()

  const [carrito, setCarrito] = useState<CarritoDto | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState<number | null>(null)
  const [eliminando, setEliminando] = useState<number | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const datos = await api.carrito()
      setCarrito(datos)
      fijarTotal(datos.totalProductos)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo cargar tu carrito.')
    } finally {
      setCargando(false)
    }
  }, [fijarTotal])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const ajustar = async (
    item: CarritoItem,
    accion: () => Promise<{ mensaje: string; carrito: CarritoDto }>
  ) => {
    if (ocupado !== null) return
    setOcupado(item.productoId)
    try {
      const respuesta = await accion()
      setCarrito(respuesta.carrito)
      fijarTotal(respuesta.carrito.totalProductos)
    } catch (e) {
      mostrarToast(e instanceof ApiError ? e.message : 'No se pudo actualizar el carrito.', 'error')
    } finally {
      setOcupado(null)
    }
  }

  const eliminar = async (item: CarritoItem) => {
    if (!window.confirm(`¿Quitar ${item.nombre} de tu carrito?`)) return
    setEliminando(item.productoId)
    try {
      const respuesta = await api.eliminarDelCarrito(item.productoId)
      setCarrito(respuesta.carrito)
      fijarTotal(respuesta.carrito.totalProductos)
      mostrarToast(`${item.nombre} se quitó del carrito.`, 'info')
    } catch (e) {
      mostrarToast(e instanceof ApiError ? e.message : 'No se pudo quitar el producto.', 'error')
    } finally {
      setEliminando(null)
    }
  }

  const vacio = !carrito || carrito.productos.length === 0

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <span className="eyebrow">Tu compra</span>
          <h1 className="page-title">Tu carrito</h1>
          <p className="page-sub">
            Ajusta las cantidades por kilogramo y revisa el total antes de continuar.
          </p>
        </div>
        <Link to="/catalogo" className="btn btn-secondary">
          <ArrowLeft size={17} /> Seguir comprando
        </Link>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => void cargar()}>
            Reintentar
          </button>
        </div>
      )}

      {cargando ? (
        <CargandoBloque mensaje="Cargando tu carrito…" />
      ) : vacio ? (
        <div className="empty-state">
          <ShoppingBasket size={42} />
          <h3>Tu carrito está vacío</h3>
          <p>Explora el catálogo y agrega tus cortes favoritos por kilogramo.</p>
          <Link to="/catalogo" className="btn btn-primary">
            Ir al catálogo <ArrowRight size={17} />
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="card card-pad">
            <div className="cart-list">
              {carrito.productos.map((item) => {
                const ocupadoItem = ocupado === item.productoId || eliminando === item.productoId
                return (
                  <article className="cart-item" key={item.productoId}>
                    <div className="cart-thumb">
                      <img src={item.imagenUrl || '/logo.svg'} alt={item.nombre} loading="lazy" />
                    </div>

                    <div className="cart-info">
                      <h3>{item.nombre}</h3>
                      <p>
                        {formatearMoneda(item.precioPorKg)} / kg · {formatearKg(item.cantidadKg)}
                      </p>
                      <div className="qty">
                        <button
                          type="button"
                          onClick={() =>
                            void ajustar(item, () => api.disminuirCantidad(item.productoId))
                          }
                          disabled={ocupadoItem}
                          aria-label={`Disminuir ${item.nombre}`}
                        >
                          <Minus size={15} />
                        </button>
                        <span>{ocupadoItem ? <Loader2 size={15} className="spin" /> : formatearKg(item.cantidadKg)}</span>
                        <button
                          type="button"
                          onClick={() =>
                            void ajustar(item, () => api.aumentarCantidad(item.productoId))
                          }
                          disabled={ocupadoItem}
                          aria-label={`Aumentar ${item.nombre}`}
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="cart-item-side">
                      <span className="cart-line-total">{formatearMoneda(item.subtotal)}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm cart-remove"
                        onClick={() => void eliminar(item)}
                        disabled={ocupadoItem}
                      >
                        <Trash2 size={15} /> Quitar
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          <aside className="card card-pad cart-summary">
            <h2 className="section-title">Resumen del pedido</h2>

            <div className="cart-summary-rows">
              <div className="summary-row">
                <span>Productos</span>
                <strong>{carrito.totalProductos}</strong>
              </div>
              <div className="summary-row">
                <span>Peso total</span>
                <strong>{formatearKg(carrito.totalKg)}</strong>
              </div>
              <div className="summary-row">
                <span>Subtotal</span>
                <strong>{formatearMoneda(carrito.total)}</strong>
              </div>
              <div className="summary-row">
                <span>Entrega</span>
                <strong>Por confirmar</strong>
              </div>
            </div>

            <div className="total-row">
              <span>Total</span>
              <strong>{formatearMoneda(carrito.total)}</strong>
            </div>

            <Link to="/checkout" className="btn btn-primary btn-lg btn-block">
              Continuar con el pedido <ArrowRight size={18} />
            </Link>
            <p className="cart-note">
              El monto de la entrega se confirma al capturar tu dirección.
            </p>
          </aside>
        </div>
      )}
    </div>
  )
}
