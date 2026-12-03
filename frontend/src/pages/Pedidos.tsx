import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ChevronRight,
  Loader2,
  ReceiptText,
  RefreshCw,
  ShoppingBag
} from 'lucide-react'
import { CargandoBloque } from '../components/CargandoPantalla'
import { EstadoBadge } from '../components/EstadoBadge'
import { TarjetaNotificaciones } from '../components/TarjetaNotificaciones'
import { useToast } from '../context/ToastContext'
import { ApiError, api } from '../lib/api'
import { formatearFechaHora, formatearKg, formatearMoneda } from '../lib/format'
import type { Pedido } from '../types'

type Filtro = 'TODOS' | 'EN_CURSO' | 'ENTREGADOS'

const filtros: { valor: Filtro; etiqueta: string }[] = [
  { valor: 'TODOS', etiqueta: 'Todos' },
  { valor: 'EN_CURSO', etiqueta: 'En curso' },
  { valor: 'ENTREGADOS', etiqueta: 'Entregados' }
]

export function Pedidos() {
  const { mostrarToast } = useToast()
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('TODOS')

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true)
    setError('')
    try {
      setPedidos(await api.misPedidos())
    } catch (e) {
      const mensaje = e instanceof ApiError ? e.message : 'No se pudieron cargar tus pedidos.'
      if (silencioso) mostrarToast(mensaje, 'error')
      else setError(mensaje)
    } finally {
      if (!silencioso) setCargando(false)
    }
  }, [mostrarToast])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const visibles = useMemo(() => {
    if (filtro === 'EN_CURSO') {
      return pedidos.filter((pedido) => pedido.estado !== 'ENTREGADO')
    }
    if (filtro === 'ENTREGADOS') {
      return pedidos.filter((pedido) => pedido.estado === 'ENTREGADO')
    }
    return pedidos
  }, [pedidos, filtro])

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <span className="eyebrow">Mis pedidos</span>
          <h1 className="page-title">Historial y seguimiento</h1>
          <p className="page-sub">
            Consulta el avance de tus compras y revisa los pedidos que ya recibiste.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void cargar(true)}
          disabled={cargando}
        >
          {cargando ? <Loader2 size={17} className="spin" /> : <RefreshCw size={17} />}
          Actualizar
        </button>
      </header>

      <TarjetaNotificaciones />

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="filters-bar">
        <div className="chips-row" role="group" aria-label="Filtrar pedidos">
          {filtros.map(({ valor, etiqueta }) => (
            <button
              key={valor}
              type="button"
              className={`chip${filtro === valor ? ' active' : ''}`}
              aria-pressed={filtro === valor}
              onClick={() => setFiltro(valor)}
            >
              {etiqueta}
            </button>
          ))}
        </div>
        <span className="order-count">
          {visibles.length} {visibles.length === 1 ? 'pedido' : 'pedidos'}
        </span>
      </div>

      {cargando ? (
        <CargandoBloque mensaje="Cargando tus pedidos…" />
      ) : visibles.length === 0 ? (
        <div className="empty-state">
          <ShoppingBag size={42} />
          <h3>
            {pedidos.length === 0 ? 'Aún no tienes pedidos' : 'No hay pedidos en este filtro'}
          </h3>
          <p>
            {pedidos.length === 0
              ? 'Explora el catálogo y haz tu primera compra de cortes frescos.'
              : 'Cambia el filtro para ver otros pedidos.'}
          </p>
          {pedidos.length === 0 && (
            <Link to="/catalogo" className="btn btn-primary">
              Ir al catálogo <ArrowRight size={17} />
            </Link>
          )}
        </div>
      ) : (
        <div className="orders-list">
          {visibles.map((pedido) => {
            const peso = pedido.detalles.reduce((suma, detalle) => suma + detalle.cantidadKg, 0)
            const resumen = pedido.detalles.map((detalle) => detalle.nombre).join(', ')

            return (
              <Link
                key={pedido.id}
                to={`/pedidos/${pedido.id}`}
                className="card order-card order-link"
              >
                <div className="order-head">
                  <div>
                    <span className="order-folio">{pedido.folio}</span>
                    <div className="order-meta">
                      <span>
                        <ReceiptText size={14} /> {formatearFechaHora(pedido.creadoUtc)}
                      </span>
                      <span>
                        {pedido.detalles.length}{' '}
                        {pedido.detalles.length === 1 ? 'producto' : 'productos'} ·{' '}
                        {formatearKg(peso)}
                      </span>
                    </div>
                  </div>
                  <EstadoBadge estado={pedido.estado} />
                </div>

                <p className="order-items">{resumen}</p>

                <div className="order-foot">
                  <span className="order-total">{formatearMoneda(pedido.total)}</span>
                  <span className="order-link-cta">
                    Ver seguimiento <ChevronRight size={16} />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
