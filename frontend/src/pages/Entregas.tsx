import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bike,
  Clock,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  UserRound
} from 'lucide-react'
import { CargandoBloque } from '../components/CargandoPantalla'
import { EstadoBadge } from '../components/EstadoBadge'
import { useToast } from '../context/ToastContext'
import { ApiError, api } from '../lib/api'
import { formatearFechaHora, formatearMoneda, mapsUrl } from '../lib/format'
import type { Pedido } from '../types'

export function Entregas() {
  const { mostrarToast } = useToast()
  const [entregas, setEntregas] = useState<Pedido[]>([])
  const [turno, setTurno] = useState<boolean | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [cambiandoTurno, setCambiandoTurno] = useState(false)

  const cargar = useCallback(
    async (silencioso = false) => {
      if (!silencioso) setCargando(true)
      setError('')
      try {
        const [lista, estadoTurno] = await Promise.all([api.entregas(), api.miTurno()])
        setEntregas(lista)
        setTurno(estadoTurno.activo)
      } catch (e) {
        const mensaje = e instanceof ApiError ? e.message : 'No se pudieron cargar tus entregas.'
        if (silencioso) mostrarToast(mensaje, 'error')
        else setError(mensaje)
      } finally {
        if (!silencioso) setCargando(false)
      }
    },
    [mostrarToast]
  )

  useEffect(() => {
    void cargar()
  }, [cargar])

  useEffect(() => {
    const temporizador = window.setInterval(() => void cargar(true), 30000)
    return () => window.clearInterval(temporizador)
  }, [cargar])

  const alternarTurno = async () => {
    if (turno === null || cambiandoTurno) return

    setCambiandoTurno(true)
    try {
      const { activo } = await api.cambiarTurno(!turno)
      setTurno(activo)
      mostrarToast(
        activo
          ? 'Turno activado. Ya puedes recibir nuevas asignaciones.'
          : 'Turno pausado. No recibirás nuevas asignaciones.',
        activo ? 'exito' : 'info'
      )
    } catch (e) {
      mostrarToast(e instanceof ApiError ? e.message : 'No se pudo cambiar tu turno.', 'error')
    } finally {
      setCambiandoTurno(false)
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <span className="eyebrow">Mis entregas</span>
          <h1 className="page-title">Entregas asignadas</h1>
          <p className="page-sub">
            Consulta tus pedidos, llama al cliente y abre la ruta en tu GPS.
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

      <div className="shift-banner">
        <div>
          <strong>{turno ? 'Turno activo' : 'Fuera de turno'}</strong>
          <p>
            {turno
              ? 'Puedes recibir nuevas asignaciones mientras tu turno esté activo.'
              : 'Activa tu turno para que el personal pueda asignarte entregas.'}
          </p>
        </div>
        <button
          type="button"
          className={`switch${turno ? ' on' : ''}`}
          role="switch"
          aria-checked={Boolean(turno)}
          aria-label={turno ? 'Pausar turno' : 'Activar turno'}
          onClick={() => void alternarTurno()}
          disabled={turno === null || cambiandoTurno}
        />
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {cargando ? (
        <CargandoBloque mensaje="Cargando tus entregas…" />
      ) : entregas.length === 0 ? (
        <div className="empty-state">
          <Bike size={42} />
          <h3>No tienes entregas asignadas</h3>
          <p>
            Cuando el personal te asigne un pedido aparecerá aquí con la dirección y el teléfono
            del cliente.
          </p>
        </div>
      ) : (
        <div className="delivery-list">
          {entregas.map((pedido) => (
            <article className="card delivery-card" key={pedido.id}>
              <div className="order-head">
                <div>
                  <span className="order-folio">{pedido.folio}</span>
                  <div className="order-meta">
                    <span>
                      <UserRound size={14} /> {pedido.cliente ?? 'Cliente'}
                    </span>
                    <span>
                      <Clock size={14} />{' '}
                      {formatearFechaHora(pedido.asignadoUtc ?? pedido.creadoUtc)}
                    </span>
                  </div>
                </div>
                <EstadoBadge estado={pedido.estado} />
              </div>

              <p className="delivery-address">
                <MapPin size={16} />
                {pedido.referencia || 'Sin referencia de domicilio'}
              </p>

              <div className="order-foot">
                <span className="order-total">{formatearMoneda(pedido.total)}</span>
                <span className={`badge ${pedido.metodoPago === 'EFECTIVO' ? 'badge-neutral' : 'badge-ENTREGADO'}`}>
                  {pedido.metodoPago === 'EFECTIVO' ? 'Cobrar en efectivo' : 'Transferencia'}
                </span>
              </div>

              <div className="delivery-actions">
                <Link to={`/entregas/${pedido.id}`} className="btn btn-primary btn-sm">
                  Ver detalle
                </Link>
                <a href={`tel:${pedido.telefono}`} className="btn btn-secondary btn-sm">
                  <Phone size={15} /> Llamar
                </a>
                {pedido.latitud != null && pedido.longitud != null && (
                  <a
                    href={mapsUrl(pedido.latitud, pedido.longitud)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-ghost btn-sm"
                  >
                    <Navigation size={15} /> Cómo llegar
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
