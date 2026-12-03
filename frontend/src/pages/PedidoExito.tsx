import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  ReceiptText,
  ShoppingBag
} from 'lucide-react'
import { EstadoBadge } from '../components/EstadoBadge'
import { TarjetaNotificaciones } from '../components/TarjetaNotificaciones'
import { ApiError, api } from '../lib/api'
import { etiquetaEstado, formatearFechaHora, formatearMoneda } from '../lib/format'
import type { Pedido } from '../types'

export function PedidoExito() {
  const { id } = useParams()
  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let vigente = true
    const pedidoId = Number(id)

    if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
      setError('No encontramos el pedido solicitado.')
      setCargando(false)
      return
    }

    api
      .pedido(pedidoId)
      .then((datos) => {
        if (vigente) setPedido(datos)
      })
      .catch((e) => {
        if (vigente) setError(e instanceof ApiError ? e.message : 'No se pudo cargar tu pedido.')
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })

    return () => {
      vigente = false
    }
  }, [id])

  if (cargando) {
    return (
      <div className="page">
        <div className="loading-block">
          <Loader2 size={20} className="spin" />
          <span>Confirmando tu pedido…</span>
        </div>
      </div>
    )
  }

  if (error || !pedido) {
    return (
      <div className="page">
        <div className="empty-state">
          <ReceiptText size={42} />
          <h3>No pudimos mostrar la confirmación</h3>
          <p>{error || 'El pedido no existe o no tienes acceso a él.'}</p>
          <Link to="/pedidos" className="btn btn-primary">
            Ver mis pedidos <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="success-wrap">
        <section className="card success-card">
          <span className="success-icon">
            <CheckCircle2 size={38} />
          </span>

          <div>
            <span className="eyebrow">Pedido confirmado</span>
            <h1>¡Gracias por tu compra!</h1>
            <p className="page-sub">
              Recibimos tu pedido y ya lo estamos preparando. Guarda tu folio para cualquier
              aclaración.
            </p>
          </div>

          <div className="folio-box">
            <span>Folio del pedido</span>
            <strong>{pedido.folio}</strong>
            <EstadoBadge estado={pedido.estado} />
          </div>

          <dl className="data-list success-data">
            <div className="data-row">
              <dt>Fecha</dt>
              <dd>{formatearFechaHora(pedido.creadoUtc)}</dd>
            </div>
            <div className="data-row">
              <dt>Estado</dt>
              <dd>{etiquetaEstado[pedido.estado]}</dd>
            </div>
            <div className="data-row">
              <dt>Método de pago</dt>
              <dd>{pedido.metodoPago === 'EFECTIVO' ? 'Efectivo al recibir' : 'Transferencia'}</dd>
            </div>
            <div className="data-row">
              <dt>Total</dt>
              <dd className="success-total">{formatearMoneda(pedido.total)}</dd>
            </div>
          </dl>

          <div className="success-actions">
            <Link to={`/pedidos/${pedido.id}`} className="btn btn-primary">
              <Clock size={17} /> Seguir mi pedido
            </Link>
            <Link to="/catalogo" className="btn btn-secondary">
              <ShoppingBag size={17} /> Seguir comprando
            </Link>
          </div>
        </section>

        <TarjetaNotificaciones />
      </div>
    </div>
  )
}
