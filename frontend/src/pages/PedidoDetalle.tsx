import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  Landmark,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  ShoppingBag,
  UserRound
} from 'lucide-react'
import { EstadoBadge } from '../components/EstadoBadge'
import { TimelinePedido } from '../components/TimelinePedido'
import { ApiError, api } from '../lib/api'
import {
  etiquetaEstado,
  formatearFechaHora,
  formatearKg,
  formatearMoneda,
  mapsUrl
} from '../lib/format'
import type { Pedido } from '../types'

export function PedidoDetalle() {
  const { id } = useParams()
  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [cargando, setCargando] = useState(true)
  const [actualizando, setActualizando] = useState(false)
  const [error, setError] = useState('')

  const cargar = useCallback(
    async (silencioso = false) => {
      const pedidoId = Number(id)

      if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
        setError('No encontramos el pedido solicitado.')
        setCargando(false)
        return
      }

      if (silencioso) setActualizando(true)
      try {
        const datos = await api.pedido(pedidoId)
        setPedido(datos)
        setError('')
      } catch (e) {
        if (!silencioso) {
          setError(e instanceof ApiError ? e.message : 'No se pudo cargar el pedido.')
        }
      } finally {
        if (silencioso) setActualizando(false)
        else setCargando(false)
      }
    },
    [id]
  )

  useEffect(() => {
    void cargar()
  }, [cargar])

  useEffect(() => {
    if (!pedido || pedido.estado === 'ENTREGADO') return
    const temporizador = window.setInterval(() => void cargar(true), 20000)
    return () => window.clearInterval(temporizador)
  }, [pedido, cargar])

  if (cargando) {
    return (
      <div className="page">
        <div className="loading-block">
          <Loader2 size={20} className="spin" />
          <span>Cargando tu pedido…</span>
        </div>
      </div>
    )
  }

  if (error || !pedido) {
    return (
      <div className="page">
        <div className="empty-state">
          <Clock size={42} />
          <h3>No pudimos abrir el pedido</h3>
          <p>{error || 'El pedido no existe o no tienes acceso a él.'}</p>
          <Link to="/pedidos" className="btn btn-primary">
            <ArrowLeft size={17} /> Volver a mis pedidos
          </Link>
        </div>
      </div>
    )
  }

  const peso = pedido.detalles.reduce((suma, detalle) => suma + detalle.cantidadKg, 0)
  const pendienteTransferencia =
    pedido.metodoPago === 'TRANSFERENCIA' &&
    !pedido.transferenciaVerificada &&
    pedido.estado !== 'ENTREGADO'

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <Link to="/pedidos" className="back-link">
            <ArrowLeft size={15} /> Mis pedidos
          </Link>
          <h1 className="page-title">Pedido {pedido.folio}</h1>
          <p className="page-sub">
            Creado el {formatearFechaHora(pedido.creadoUtc)} · Estado actual:{' '}
            {etiquetaEstado[pedido.estado].toLowerCase()}
          </p>
        </div>
        <div className="detail-actions">
          <EstadoBadge estado={pedido.estado} />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void cargar(true)}
            disabled={actualizando}
          >
            {actualizando ? <Loader2 size={15} className="spin" /> : <RefreshCw size={15} />}
            Actualizar
          </button>
        </div>
      </header>

      {pedido.estado === 'ENTREGADO' && (
        <div className="notify-card activa">
          <span className="notify-icon">
            <CheckCircle2 size={21} />
          </span>
          <div className="notify-text">
            <strong>Pedido entregado</strong>
            <p>
              {pedido.entregadoUtc
                ? `Entregado el ${formatearFechaHora(pedido.entregadoUtc)}`
                : 'Tu pedido fue entregado'}{' '}
              · ¡Gracias por tu compra!
            </p>
          </div>
        </div>
      )}

      {pendienteTransferencia && (
        <div className="alert alert-info" role="status">
          <Landmark size={17} />
          <span>
            Tu pago por transferencia está pendiente de verificación. El personal lo revisará
            antes de que el pedido salga a ruta.
          </span>
        </div>
      )}

      <div className="detail-grid">
        <section className="card card-pad">
          <div className="section-head">
            <div>
              <h2>Avance del pedido</h2>
              <p>Se actualiza automáticamente cada 20 segundos.</p>
            </div>
            <Clock size={20} />
          </div>
          <TimelinePedido pedido={pedido} />
        </section>

        <aside className="card card-pad">
          <div className="section-head">
            <div>
              <h2>Resumen</h2>
              <p>Datos de entrega y pago.</p>
            </div>
            <ShoppingBag size={20} />
          </div>

          <dl className="data-list">
            <div className="data-row">
              <dt>Productos</dt>
              <dd>{pedido.detalles.length}</dd>
            </div>
            <div className="data-row">
              <dt>Peso total</dt>
              <dd>{formatearKg(peso)}</dd>
            </div>
            <div className="data-row">
              <dt>Método de pago</dt>
              <dd className="inline-detail">
                {pedido.metodoPago === 'EFECTIVO' ? <Banknote size={15} /> : <Landmark size={15} />}
                {pedido.metodoPago === 'EFECTIVO' ? 'Efectivo' : 'Transferencia'}
              </dd>
            </div>
            <div className="data-row">
              <dt>Repartidor</dt>
              <dd className="inline-detail">
                <UserRound size={15} />
                {pedido.repartidor ?? 'Por asignar'}
              </dd>
            </div>
            <div className="data-row">
              <dt>Teléfono</dt>
              <dd>
                <a href={`tel:${pedido.telefono}`} className="inline-detail">
                  <Phone size={15} /> {pedido.telefono}
                </a>
              </dd>
            </div>
            <div className="data-row">
              <dt>Referencia</dt>
              <dd>{pedido.referencia || 'Sin referencia'}</dd>
            </div>
            <div className="data-row">
              <dt>Ubicación</dt>
              <dd>
                {pedido.latitud != null && pedido.longitud != null ? (
                  <a
                    href={mapsUrl(pedido.latitud, pedido.longitud)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-detail"
                  >
                    <MapPin size={15} /> Ver en el mapa
                  </a>
                ) : (
                  'Sin GPS'
                )}
              </dd>
            </div>
          </dl>

          <div className="order-total-box">
            <span>Total</span>
            <strong>{formatearMoneda(pedido.total)}</strong>
          </div>
        </aside>
      </div>

      <section className="card card-pad">
        <div className="section-head">
          <div>
            <h2>Productos del pedido</h2>
            <p>{pedido.detalles.length} cortes seleccionados.</p>
          </div>
          <ArrowRight size={20} />
        </div>

        <div className="checkout-items">
          {pedido.detalles.map((detalle) => (
            <div className="checkout-item" key={detalle.productoId}>
              <div>
                <strong>{detalle.nombre}</strong>
                <span>
                  {formatearKg(detalle.cantidadKg)} · {formatearMoneda(detalle.precioPorKg)}/kg
                </span>
              </div>
              <span>{formatearMoneda(detalle.subtotal)}</span>
            </div>
          ))}
        </div>

        <div className="order-total-box">
          <span>Total del pedido</span>
          <strong>{formatearMoneda(pedido.total)}</strong>
        </div>
      </section>

      <div className="detail-actions">
        <Link to="/catalogo" className="btn btn-secondary">
          <ShoppingBag size={17} /> Volver al catálogo
        </Link>
        <Link to="/pedidos" className="btn btn-ghost">
          Ver todos mis pedidos
        </Link>
      </div>
    </div>
  )
}
