import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  Loader2,
  Minus,
  Plus,
  Search,
  SearchX,
  ShoppingCart,
  X
} from 'lucide-react'
import { CargandoBloque } from '../components/CargandoPantalla'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { ApiError, api } from '../lib/api'
import { formatearKg, formatearMoneda } from '../lib/format'
import type { Producto } from '../types'

const categorias = ['Todas', 'Res', 'Pollo', 'Cerdo', 'Embutidos'] as const
type CategoriaFiltro = (typeof categorias)[number]

const pasoCantidad = 0.5

export function Catalogo() {
  const { mostrarToast } = useToast()
  const { fijarTotal } = useCart()

  const [productos, setProductos] = useState<Producto[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState<CategoriaFiltro>('Todas')

  const [detalle, setDetalle] = useState<Producto | null>(null)
  const [detalleAbierto, setDetalleAbierto] = useState(false)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)
  const [cantidad, setCantidad] = useState(1)
  const [agregando, setAgregando] = useState(false)
  const [agregados, setAgregados] = useState<Record<number, boolean>>({})
  const temporizadores = useRef<Record<number, number>>({})

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      setProductos(await api.catalogo())
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo cargar el catálogo.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  useEffect(
    () => () => {
      Object.values(temporizadores.current).forEach((id) => window.clearTimeout(id))
    },
    []
  )

  useEffect(() => {
    if (!detalleAbierto) return
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const cerrarConEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDetalleAbierto(false)
    }
    window.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.body.style.overflow = anterior
      window.removeEventListener('keydown', cerrarConEscape)
    }
  }, [detalleAbierto])

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase('es-MX')
    return productos.filter((producto) => {
      const coincideCategoria = categoria === 'Todas' || producto.categoria === categoria
      const coincideTexto =
        !texto ||
        producto.nombre.toLocaleLowerCase('es-MX').includes(texto) ||
        producto.descripcion.toLocaleLowerCase('es-MX').includes(texto)
      return coincideCategoria && coincideTexto
    })
  }, [productos, busqueda, categoria])

  const abrirDetalle = async (producto: Producto) => {
    setDetalle(producto)
    setCantidad(1)
    setDetalleAbierto(true)
    setCargandoDetalle(true)
    try {
      const respuesta = await api.producto(producto.id)
      setDetalle(respuesta.producto)
    } catch {
      // Si el detalle falla conservamos la información de la tarjeta.
    } finally {
      setCargandoDetalle(false)
    }
  }

  const agregar = async (producto: Producto, kilos: number, cerrarModal = false) => {
    if (agregando) return
    setAgregando(true)
    try {
      const respuesta = await api.agregarAlCarrito(producto.id, kilos)
      fijarTotal(respuesta.carrito.totalProductos)
      mostrarToast(
        `${kilos === 1 ? '1 kg' : `${kilos} kg`} de ${producto.nombre} agregado al carrito.`,
        'exito'
      )
      setAgregados((actual) => ({ ...actual, [producto.id]: true }))
      window.clearTimeout(temporizadores.current[producto.id])
      temporizadores.current[producto.id] = window.setTimeout(() => {
        setAgregados((actual) => ({ ...actual, [producto.id]: false }))
      }, 1800)
      if (cerrarModal) setDetalleAbierto(false)
    } catch (e) {
      mostrarToast(e instanceof ApiError ? e.message : 'No se pudo agregar el producto.', 'error')
    } finally {
      setAgregando(false)
    }
  }

  const cambiarCantidad = (delta: number) => {
    setCantidad((actual) => {
      const existencia = detalle?.existenciaKg ?? 0
      const maxima = Math.max(pasoCantidad, Math.floor(existencia / pasoCantidad) * pasoCantidad)
      return Math.min(maxima, Math.max(pasoCantidad, Number((actual + delta).toFixed(2))))
    })
  }

  return (
    <div className="page">
      <section className="hero">
        <div>
          <span className="eyebrow">Catálogo CarniExpress</span>
          <h1>Cortes frescos, listos para tu mesa.</h1>
          <p>
            Elige entre res, pollo, cerdo y embutidos. Todos nuestros productos se venden por
            kilogramo y se preparan el mismo día de tu entrega.
          </p>
          <div className="hero-actions">
            <Link to="/carrito" className="btn btn-light">
              <ShoppingCart size={18} /> Ver mi carrito
            </Link>
            <a href="#productos" className="btn btn-ghost-light">
              Explorar cortes <ArrowRight size={17} />
            </a>
          </div>
        </div>
        <img className="hero-art" src="/productos/res.svg" alt="" aria-hidden="true" />
      </section>

      <div className="section-head" id="productos">
        <div>
          <h2 className="section-title">Nuestros productos</h2>
          <p className="section-sub">
            {cargando
              ? 'Cargando catálogo…'
              : `${filtrados.length} de ${productos.length} productos disponibles`}
          </p>
        </div>
      </div>

      <div className="card card-pad toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="search"
            className="input"
            placeholder="Buscar por nombre o descripción…"
            aria-label="Buscar productos"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
          />
        </div>

        <div className="chips-row" role="group" aria-label="Filtrar por categoría">
          {categorias.map((nombre) => (
            <button
              key={nombre}
              type="button"
              className={`chip${categoria === nombre ? ' active' : ''}`}
              aria-pressed={categoria === nombre}
              onClick={() => setCategoria(nombre)}
            >
              {nombre}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => void cargar()}>
            Reintentar
          </button>
        </div>
      )}

      {cargando ? (
        <CargandoBloque mensaje="Cargando cortes disponibles…" />
      ) : filtrados.length === 0 ? (
        <div className="empty-state">
          <SearchX size={38} />
          <h3>Sin resultados</h3>
          <p>No encontramos productos con esos filtros. Prueba con otra búsqueda o categoría.</p>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setBusqueda('')
              setCategoria('Todas')
            }}
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <div className="products-grid">
          {filtrados.map((producto) => {
            const agotado = !producto.disponible || producto.existenciaKg < pasoCantidad
            const recienAgregado = agregados[producto.id]
            return (
              <article className="product-card" key={producto.id}>
                <button
                  type="button"
                  className="product-image"
                  onClick={() => void abrirDetalle(producto)}
                  aria-label={`Ver detalle de ${producto.nombre}`}
                >
                  <img src={producto.imagenUrl} alt={producto.nombre} loading="lazy" />
                  <span className={`badge ${agotado ? 'badge-danger' : 'badge-ENTREGADO'}`}>
                    {agotado ? 'Agotado' : 'Disponible'}
                  </span>
                </button>

                <div className="product-body">
                  <span className="product-category">{producto.categoria}</span>
                  <h3 className="product-name">{producto.nombre}</h3>
                  <p className="product-price">
                    {formatearMoneda(producto.precioPorKg)} <small>/ kg</small>
                  </p>
                  <p className="product-stock">
                    {agotado ? 'Sin existencia por el momento' : `${formatearKg(producto.existenciaKg)} disponibles`}
                  </p>

                  <div className="product-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm btn-block"
                      disabled={agotado || agregando}
                      onClick={() => void agregar(producto, 1)}
                    >
                      {recienAgregado ? <Check size={16} /> : <Plus size={16} />}
                      {recienAgregado ? 'Agregado' : 'Agregar 1 kg'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => void abrirDetalle(producto)}
                      aria-label={`Ver detalle de ${producto.nombre}`}
                    >
                      Ver
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {detalleAbierto && detalle && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDetalleAbierto(false)
          }}
        >
          <div
            className="modal modal-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="detalle-titulo"
          >
            <div className="modal-head">
              <div>
                <span className="product-category">{detalle.categoria}</span>
                <h2 id="detalle-titulo">{detalle.nombre}</h2>
                <p>{formatearMoneda(detalle.precioPorKg)} por kilogramo</p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setDetalleAbierto(false)}
                aria-label="Cerrar detalle"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-media">
                  <img src={detalle.imagenUrl} alt={detalle.nombre} />
                </div>

                <div className="detail-info">
                  <span
                    className={`badge ${
                      detalle.disponible && detalle.existenciaKg >= pasoCantidad
                        ? 'badge-ENTREGADO'
                        : 'badge-danger'
                    }`}
                  >
                    {detalle.disponible && detalle.existenciaKg >= pasoCantidad
                      ? 'Disponible'
                      : 'No disponible'}
                  </span>
                  <p>{detalle.descripcion}</p>
                  <p className="detail-stock">
                    Existencia: <strong>{formatearKg(detalle.existenciaKg)}</strong>
                  </p>

                  {cargandoDetalle && (
                    <p className="detail-loading">
                      <Loader2 size={16} className="spin" /> Actualizando disponibilidad…
                    </p>
                  )}
                </div>
              </div>

              <div className="detail-buy">
                <div>
                  <span className="label">Cantidad</span>
                  <div className="qty qty-lg">
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(-pasoCantidad)}
                      disabled={cantidad <= pasoCantidad}
                      aria-label="Disminuir cantidad"
                    >
                      <Minus size={16} />
                    </button>
                    <span>{formatearKg(cantidad)}</span>
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(pasoCantidad)}
                      disabled={cantidad + pasoCantidad > detalle.existenciaKg}
                      aria-label="Aumentar cantidad"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                <div className="detail-total">
                  <span className="label">Subtotal</span>
                  <strong>{formatearMoneda(detalle.precioPorKg * cantidad)}</strong>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  disabled={
                    agregando || !detalle.disponible || detalle.existenciaKg < pasoCantidad
                  }
                  onClick={() => void agregar(detalle, cantidad, true)}
                >
                  {agregando ? <Loader2 size={18} className="spin" /> : <ShoppingCart size={18} />}
                  Agregar al carrito
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
