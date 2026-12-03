import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Clock,
  Landmark,
  Loader2,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
  RefreshCw,
  ShoppingBag,
  UserRound
} from 'lucide-react'
import { EstadoBadge } from '../components/EstadoBadge'
import { useToast } from '../context/ToastContext'
import { ApiError, api } from '../lib/api'
import {
  formatearFechaHora,
  formatearKg,
  formatearMoneda,
  mapsUrl
} from '../lib/format'
import type { Pedido } from '../types'

export function EntregaDetalle() {
  const { id } = useParams()
  const { mostrarToast } = useToast()

  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [cargando, setCargando] = useState(true)
  const [actualizando, setActualizando] = useState(false)
  const [error, setError] = useState('')
  const [confirmoEntrega, setConfirmoEntrega] = useState(false)
  const [confirmoCobro, setConfirmoCobro] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const cargar = useCallback(
    async (silencioso = false) => {
      const pedidoId = Number(id)

      if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
        setError('No encontramos la entrega solicitada.')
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
          setError(e instanceof ApiError ? e.message : 'No se pudo cargar la entrega.')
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
    const temporizador = window.setInterval(() => void cargar(true), 30000)
    return () => window.clearInterval(temporizador)
  }, [pedido, cargar])

  if (cargando) {
    return (
      <div className="page">
        <div className="loading-block">
          <Loader2 size={20} className="spin" />
          <span>Cargando entrega…</span>
        </div>
      </div>
    )
  }

  if (error || !pedido) {
    return (
      <div className="page">
        <div className="empty-state">
          <MapPin size={42} />
          <h3>No pudimos abrir la entrega</h3>
          <p>{error || 'El pedido no existe o no está asignado a ti.'}</p>
          <Link to="/entregas" className="btn btn-primary">
            <ArrowLeft size={17} /> Volver a mis entregas
          </Link>
        </div>
      </div>
    )
  }

  const efectivo = pedido.metodoPago === 'EFECTIVO'
  const transferenciaPendiente =
    pedido.metodoPago === 'TRANSFERENCIA' && !pedido.transferenciaVerificada
  const peso = pedido.detalles.reduce((suma, detalle) => suma + detalle.cantidadKg, 0)
  const enRuta = pedido.estado === 'RUTA'
  const entregado = pedido.estado === 'ENTREGADO'
  const puedeEntregar =
    enRuta &&
    confirmoEntrega &&
    (!efectivo || confirmoCobro) &&
    !transferenciaPendiente &&
    !enviando

  const confirmarEntrega = async () => {
    if (!puedeEntregar) return

    setEnviando(true)
    setError('')
    try {
      const actualizado = await api.entregar(pedido.id, efectivo)
      setPedido(actualizado)
      mostrarToast(`Pedido ${actualizado.folio} entregado correctamente.`, 'exito')
    } catch (e) {
      const mensaje = e instanceof ApiError ? e.message : 'No se pudo confirmar la entrega.'
      setError(mensaje)
      mostrarToast(mensaje, 'error')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <Link to="/entregas" className="back-link">
            <ArrowLeft size={15} /> Mis entregas
          </Link>
          <h1 className="page-title">Pedido {pedido.folio}</h1>
          <p className="page-sub">
            {pedido.cliente ?? 'Cliente'} · asignado el{' '}
            {formatearFechaHora(pedido.asignadoUtc ?? pedido.creadoUtc)}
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

      {entregado && (
        <div className="notify-card activa">
          <span className="notify-icon">
            <CheckCircle2 size={21} />
          </span>
          <div className="notify-text">
            <strong>Entrega completada</strong>
            <p>
              {pedido.entregadoUtc
                ? `Entregado el ${formatearFechaHora(pedido.entregadoUtc)}`
                : 'El pedido fue entregado'}{' '}
              ·{' '}
              {pedido.efectivoCobrado
                ? `Cobro en efectivo registrado por ${formatearMoneda(pedido.total)}.`
                : 'Pago por transferencia verificado.'}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="detail-grid">
        <section className="card card-pad">
          <div className="section-head">
            <div>
              <h2>Dirección de entrega</h2>
              <p>Datos para localizar al cliente.</p>
            </div>
            <MapPin size={20} />
          </div>

          <p className="delivery-address-big">
            <MapPin size={18} />
            {pedido.referencia || 'Sin referencia de domicilio'}
          </p>

          <dl className="data-list">
            <div className="data-row">
              <dt>Cliente</dt>
              <dd className="inline-detail">
                <UserRound size={15} /> {pedido.cliente ?? 'Cliente'}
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
              <dt>Ubicación GPS</dt>
              <dd>
                {pedido.latitud != null && pedido.longitud != null
                  ? `${pedido.latitud.toFixed(5)}, ${pedido.longitud.toFixed(5)}`
                  : 'Sin GPS. Usa la referencia.'}
              </dd>
            </div>
          </dl>

          <div className="delivery-actions">
            <a href={`tel:${pedido.telefono}`} className="btn btn-primary">
              <Phone size={16} /> Llamar al cliente
            </a>
            {pedido.latitud != null && pedido.longitud != null && (
              <a
                href={mapsUrl(pedido.latitud, pedido.longitud)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
              >
                <Navigation size={16} /> Abrir ruta
              </a>
            )}
          </div>
        </section>

        <aside className="card card-pad">
          <div className="section-head">
            <div>
              <h2>Resumen</h2>
              <p>Productos y pago del pedido.</p>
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
                {efectivo ? <Banknote size={15} /> : <Landmark size={15} />}
                {efectivo ? 'Efectivo' : 'Transferencia'}
              </dd>
            </div>
            {!efectivo && (
              <div className="data-row">
                <dt>Verificación</dt>
                <dd>
                  <span
                    className={`badge ${
                      pedido.transferenciaVerificada ? 'badge-ENTREGADO' : 'badge-danger'
                    }`}
                  >
                    {pedido.transferenciaVerificada ? 'Verificada' : 'Pendiente'}
                  </span>
                </dd>
              </div>
            )}
          </dl>

          <div className="order-total-box">
            <span>{efectivo ? 'Cobrar' : 'Total'}</span>
            <strong>{formatearMoneda(pedido.total)}</strong>
          </div>

          {efectivo && !entregado && (
            <p className="delivery-note">
              Cobra {formatearMoneda(pedido.total)} en efectivo al momento de entregar.
            </p>
          )}
        </aside>
      </div>

      <section className="card card-pad">
        <div className="section-head">
          <div>
            <h2>Productos del pedido</h2>
            <p>Verifica que la bolsa coincida con este listado.</p>
          </div>
          <PackageCheck size={20} />
        </div>

        <div className="checkout-items">
          {pedido.detalles.map((detalle) => (
            <div className="checkout-item" key={detalle.productoId}>
              <div>
                <strong>{detalle.nombre}</strong>
                <span>{formatearKg(detalle.cantidadKg)}</span>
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

      <section className="card card-pad">
        <div className="section-head">
          <div>
            <h2>Confirmar entrega</h2>
            <p>Firma la entrega cuando estés frente al cliente.</p>
          </div>
          <CheckCircle2 size={20} />
        </div>

        {entregado ? (
          <div className="notify-card activa">
            <span className="notify-icon">
              <CheckCircle2 size={21} />
            </span>
            <div className="notify-text">
              <strong>Este pedido ya fue confirmado</strong>
              <p>No necesitas realizar más acciones sobre esta entrega.</p>
            </div>
          </div>
        ) : !enRuta ? (
          <div className="notify-card inactiva">
            <span className="notify-icon">
              <Clock size={21} />
            </span>
            <div className="notify-text">
              <strong>El pedido aún no está en ruta</strong>
              <p>
                Espera a que el personal marque el pedido como en ruta para poder confirmar la
                entrega.
              </p>
            </div>
          </div>
        ) : (
          <div className="delivery-confirm">
            <label className="check-row">
              <input
                type="checkbox"
                checked={confirmoEntrega}
                onChange={(evento) => setConfirmoEntrega(evento.target.checked)}
              />
              <span>
                <strong>Confirmo que entregué el pedido</strong>
                <span>Entregué los productos al cliente en la dirección indicada.</span>
              </span>
            </label>

            {efectivo && (
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={confirmoCobro}
                  onChange={(evento) => setConfirmoCobro(evento.target.checked)}
                />
                <span>
                  <strong>Confirmo el cobro en efectivo</strong>
                  <span>Recibí {formatearMoneda(pedido.total)} en efectivo.</span>
                </span>
              </label>
            )}

            {transferenciaPendiente && (
              <div className="alert alert-warning" role="status">
                La transferencia aún no ha sido verificada por el personal.
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              onClick={() => void confirmarEntrega()}
              disabled={!puedeEntregar}
            >
              {enviando ? (
                <Loader2 size={18} className="spin" />
              ) : (
                <PackageCheck size={18} />
              )}
              {enviando ? 'Confirmando…' : 'Marcar como entregado'}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
