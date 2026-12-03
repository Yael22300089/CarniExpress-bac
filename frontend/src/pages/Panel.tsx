import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Banknote,
  Inbox,
  Landmark,
  Loader2,
  RefreshCw,
  Search,
  UserRound
} from 'lucide-react'
import { CargandoBloque } from '../components/CargandoPantalla'
import { EstadoBadge } from '../components/EstadoBadge'
import { useToast } from '../context/ToastContext'
import { ApiError, api } from '../lib/api'
import { etiquetaEstado, formatearFechaHora, formatearMoneda, pasosEstado } from '../lib/format'
import type { EstadoPedido, PanelPedidos } from '../types'

type Filtro = EstadoPedido | 'TODOS'

const clasesEstado: Record<EstadoPedido, string> = {
  RECIBIDO: 'recibido',
  PREPARACION: 'preparacion',
  RUTA: 'ruta',
  ENTREGADO: 'entregado'
}

const etiquetasCortas: Record<EstadoPedido, string> = {
  RECIBIDO: 'Nuevos',
  PREPARACION: 'En preparación',
  RUTA: 'En ruta',
  ENTREGADO: 'Entregados'
}

export function Panel() {
  const { mostrarToast } = useToast()
  const [panel, setPanel] = useState<PanelPedidos | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('TODOS')
  const [busqueda, setBusqueda] = useState('')

  const cargar = useCallback(
    async (silencioso = false) => {
      if (!silencioso) setCargando(true)
      setError('')
      try {
        setPanel(await api.panel())
      } catch (e) {
        const mensaje = e instanceof ApiError ? e.message : 'No se pudo cargar el panel de pedidos.'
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

  const pedidos = useMemo(() => {
    if (!panel) return []
    const consulta = busqueda.trim().toLowerCase()

    return panel.pedidos.filter((pedido) => {
      if (filtro !== 'TODOS' && pedido.estado !== filtro) return false
      if (!consulta) return true

      return (
        pedido.folio.toLowerCase().includes(consulta) ||
        (pedido.cliente ?? '').toLowerCase().includes(consulta) ||
        pedido.referencia.toLowerCase().includes(consulta)
      )
    })
  }, [panel, filtro, busqueda])

  const contadores = panel?.contadores

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <span className="eyebrow">Panel de pedidos</span>
          <h1 className="page-title">Pedidos entrantes</h1>
          <p className="page-sub">
            Revisa el estado de todos los pedidos. La información se actualiza cada 30 segundos.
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

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {cargando && !panel ? (
        <CargandoBloque mensaje="Cargando panel de pedidos…" />
      ) : (
        <>
          <div className="stat-grid">
            {pasosEstado.map((estado) => (
              <button
                key={estado}
                type="button"
                className={`card stat-card ${clasesEstado[estado]}${
                  filtro === estado ? ' activo' : ''
                }`}
                onClick={() => setFiltro(filtro === estado ? 'TODOS' : estado)}
                aria-pressed={filtro === estado}
              >
                <small>{etiquetasCortas[estado]}</small>
                <strong>{contadores?.[estado] ?? 0}</strong>
              </button>
            ))}
          </div>

          <section className="card card-pad panel-card">
            <div className="filters-bar">
              <div className="chips-row" role="group" aria-label="Filtrar por estado">
                <button
                  type="button"
                  className={`chip${filtro === 'TODOS' ? ' active' : ''}`}
                  aria-pressed={filtro === 'TODOS'}
                  onClick={() => setFiltro('TODOS')}
                >
                  Todos
                </button>
                {pasosEstado.map((estado) => (
                  <button
                    key={estado}
                    type="button"
                    className={`chip${filtro === estado ? ' active' : ''}`}
                    aria-pressed={filtro === estado}
                    onClick={() => setFiltro(estado)}
                  >
                    {etiquetasCortas[estado]}
                  </button>
                ))}
              </div>

              <div className="search-box">
                <Search size={17} />
                <input
                  className="input"
                  type="search"
                  placeholder="Buscar folio, cliente o referencia"
                  value={busqueda}
                  onChange={(event) => setBusqueda(event.target.value)}
                  aria-label="Buscar pedidos"
                />
              </div>
            </div>

            <div className="panel-results">
              <span className="order-count">
                {pedidos.length} {pedidos.length === 1 ? 'pedido' : 'pedidos'}
                {filtro !== 'TODOS' && ` · ${etiquetaEstado[filtro]}`}
              </span>
              <span className="panel-live">
                <span className="live-dot" /> En vivo
              </span>
            </div>

            {pedidos.length === 0 ? (
              <div className="empty-state panel-empty">
                {panel?.pedidos.length === 0 ? <Inbox size={38} /> : <Search size={38} />}
                <h3>
                  {panel?.pedidos.length === 0
                    ? 'Todavía no hay pedidos'
                    : 'No encontramos pedidos con ese filtro'}
                </h3>
                <p>
                  {panel?.pedidos.length === 0
                    ? 'Cuando un cliente confirme su compra aparecerá en esta tabla.'
                    : 'Cambia el estado o ajusta la búsqueda para ver otros pedidos.'}
                </p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Folio</th>
                      <th>Cliente</th>
                      <th>Recibido</th>
                      <th>Estado</th>
                      <th>Pago</th>
                      <th>Repartidor</th>
                      <th className="num">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidos.map((pedido) => (
                      <tr key={pedido.id}>
                        <td>
                          <span className="table-folio">{pedido.folio}</span>
                          <span className="table-sub">
                            {pedido.detalles.length}{' '}
                            {pedido.detalles.length === 1 ? 'producto' : 'productos'}
                          </span>
                        </td>
                        <td>
                          <span className="table-strong">{pedido.cliente ?? 'Cliente'}</span>
                          <span className="table-sub">{pedido.referencia || 'Sin referencia'}</span>
                        </td>
                        <td className="table-nowrap">{formatearFechaHora(pedido.creadoUtc)}</td>
                        <td>
                          <EstadoBadge estado={pedido.estado} />
                        </td>
                        <td>
                          <span className="table-pay">
                            {pedido.metodoPago === 'EFECTIVO' ? (
                              <Banknote size={14} />
                            ) : (
                              <Landmark size={14} />
                            )}
                            {pedido.metodoPago === 'EFECTIVO' ? 'Efectivo' : 'Transferencia'}
                          </span>
                          {pedido.metodoPago === 'TRANSFERENCIA' && (
                            <span
                              className={`badge ${
                                pedido.transferenciaVerificada ? 'badge-ENTREGADO' : 'badge-danger'
                              }`}
                            >
                              {pedido.transferenciaVerificada ? 'Verificada' : 'Pendiente'}
                            </span>
                          )}
                        </td>
                        <td>
                          <span className="table-pay">
                            <UserRound size={14} />
                            {pedido.repartidor ?? 'Sin asignar'}
                          </span>
                        </td>
                        <td className="num table-total">{formatearMoneda(pedido.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
