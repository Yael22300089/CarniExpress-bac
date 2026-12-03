import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Banknote,
  CheckCircle2,
  Inbox,
  Landmark,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  UserRound,
  X
} from 'lucide-react'
import { CargandoBloque } from '../components/CargandoPantalla'
import { EstadoBadge } from '../components/EstadoBadge'
import { TimelinePedido } from '../components/TimelinePedido'
import { useToast } from '../context/ToastContext'
import { ApiError, api } from '../lib/api'
import {
  etiquetaEstado,
  formatearFechaHora,
  formatearKg,
  formatearMoneda,
  indiceEstado,
  mapsUrl,
  pasosEstado
} from '../lib/format'
import type { EstadoPedido, PanelPedidos, Pedido, Repartidor } from '../types'

type Filtro = EstadoPedido | 'TODOS'
type Accion = 'estado' | 'repartidor' | 'transferencia'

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

  const [seleccionado, setSeleccionado] = useState<Pedido | null>(null)
  const [repartidores, setRepartidores] = useState<Repartidor[]>([])
  const [repartidorSel, setRepartidorSel] = useState('')
  const [ocupado, setOcupado] = useState<Accion | null>(null)
  const [accionError, setAccionError] = useState('')

  const cargar = useCallback(
    async (silencioso = false) => {
      if (!silencioso) setCargando(true)
      setError('')
      try {
        const datos = await api.panel()
        setPanel(datos)
        setSeleccionado((actual) =>
          actual ? datos.pedidos.find((pedido) => pedido.id === actual.id) ?? actual : actual
        )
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

  useEffect(() => {
    let vigente = true
    api
      .repartidores()
      .then((lista) => {
        if (vigente) setRepartidores(lista)
      })
      .catch(() => {
        /* La lista se puede reintentar al abrir el panel. */
      })
    return () => {
      vigente = false
    }
  }, [])

  useEffect(() => {
    if (!seleccionado) return
    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') setSeleccionado(null)
    }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [seleccionado])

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

  const abrir = (pedido: Pedido) => {
    setSeleccionado(pedido)
    setRepartidorSel(pedido.repartidorId ? String(pedido.repartidorId) : '')
    setAccionError('')
  }

  const cerrar = () => {
    if (ocupado) return
    setSeleccionado(null)
    setAccionError('')
  }

  const recargarSeleccionado = async (id: number) => {
    const actualizado = await api.pedido(id)
    setSeleccionado(actualizado)
  }

  const cambiarEstado = async (nuevo: EstadoPedido) => {
    if (!seleccionado || ocupado) return

    const actual = indiceEstado(seleccionado.estado)
    const destino = indiceEstado(nuevo)
    const retroceso = destino < actual

    if (
      retroceso &&
      !window.confirm(
        `¿Regresar el pedido ${seleccionado.folio} a "${etiquetaEstado[nuevo]}"?`
      )
    ) {
      return
    }

    setOcupado('estado')
    setAccionError('')
    try {
      const actualizado = await api.cambiarEstado(seleccionado.id, nuevo, retroceso)
      setSeleccionado(actualizado)
      mostrarToast(
        `Pedido ${actualizado.folio}: ${etiquetaEstado[actualizado.estado].toLowerCase()}.`,
        'exito'
      )
      await cargar(true)
    } catch (e) {
      const mensaje = e instanceof ApiError ? e.message : 'No se pudo actualizar el estado.'
      setAccionError(mensaje)
      mostrarToast(mensaje, 'error')
    } finally {
      setOcupado(null)
    }
  }

  const asignarRepartidor = async () => {
    if (!seleccionado || ocupado) return

    if (!repartidorSel) {
      setAccionError('Selecciona un repartidor con turno activo.')
      return
    }

    setOcupado('repartidor')
    setAccionError('')
    try {
      await api.asignarRepartidor(seleccionado.id, Number(repartidorSel))
      await recargarSeleccionado(seleccionado.id)
      mostrarToast('Repartidor asignado correctamente.', 'exito')
      await cargar(true)
    } catch (e) {
      const mensaje = e instanceof ApiError ? e.message : 'No se pudo asignar al repartidor.'
      setAccionError(mensaje)
      mostrarToast(mensaje, 'error')
    } finally {
      setOcupado(null)
    }
  }

  const verificarTransferencia = async () => {
    if (!seleccionado || ocupado) return

    setOcupado('transferencia')
    setAccionError('')
    try {
      await api.verificarTransferencia(seleccionado.id)
      await recargarSeleccionado(seleccionado.id)
      mostrarToast('Transferencia verificada.', 'exito')
      await cargar(true)
    } catch (e) {
      const mensaje = e instanceof ApiError ? e.message : 'No se pudo verificar la transferencia.'
      setAccionError(mensaje)
      mostrarToast(mensaje, 'error')
    } finally {
      setOcupado(null)
    }
  }

  const indice = seleccionado ? indiceEstado(seleccionado.estado) : 0
  const siguiente = indice < pasosEstado.length - 1 ? pasosEstado[indice + 1] : null
  const anterior = indice > 0 ? pasosEstado[indice - 1] : null
  const verificarRuta =
    siguiente === 'RUTA' &&
    Boolean(seleccionado) &&
    (!seleccionado?.repartidorId ||
      (seleccionado?.metodoPago === 'TRANSFERENCIA' && !seleccionado?.transferenciaVerificada))
  const puedeAvanzar = Boolean(siguiente) && siguiente !== 'ENTREGADO' && !verificarRuta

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
                      <th>Acciones</th>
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
                        <td>
                          <div className="acciones">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => abrir(pedido)}
                            >
                              Gestionar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {seleccionado && (
        <div className="drawer-backdrop" role="presentation" onClick={cerrar}>
          <aside
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="panel-pedido-titulo"
            onClick={(evento) => evento.stopPropagation()}
          >
            <header className="drawer-head">
              <div>
                <span className="eyebrow">Pedido {seleccionado.folio}</span>
                <h2 id="panel-pedido-titulo">{seleccionado.cliente ?? 'Cliente'}</h2>
                <div className="drawer-status">
                  <EstadoBadge estado={seleccionado.estado} />
                  <span>{formatearFechaHora(seleccionado.creadoUtc)}</span>
                </div>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={cerrar}
                aria-label="Cerrar detalle"
                disabled={Boolean(ocupado)}
              >
                <X size={19} />
              </button>
            </header>

            <div className="drawer-body">
              {accionError && (
                <div className="alert alert-error" role="alert">
                  {accionError}
                </div>
              )}

              <section className="drawer-section">
                <h3>Progreso</h3>
                <TimelinePedido pedido={seleccionado} />
              </section>

              <section className="drawer-section">
                <h3>Entrega</h3>
                <dl className="data-list">
                  <div className="data-row">
                    <dt>Teléfono</dt>
                    <dd>
                      <a href={`tel:${seleccionado.telefono}`} className="inline-detail">
                        <Phone size={15} /> {seleccionado.telefono}
                      </a>
                    </dd>
                  </div>
                  <div className="data-row">
                    <dt>Referencia</dt>
                    <dd>{seleccionado.referencia || 'Sin referencia'}</dd>
                  </div>
                  <div className="data-row">
                    <dt>Ubicación</dt>
                    <dd>
                      {seleccionado.latitud != null && seleccionado.longitud != null ? (
                        <a
                          href={mapsUrl(seleccionado.latitud, seleccionado.longitud)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-detail"
                        >
                          <MapPin size={15} /> Abrir mapa
                        </a>
                      ) : (
                        'Sin GPS'
                      )}
                    </dd>
                  </div>
                  <div className="data-row">
                    <dt>Peso total</dt>
                    <dd>
                      {formatearKg(
                        seleccionado.detalles.reduce((suma, detalle) => suma + detalle.cantidadKg, 0)
                      )}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="drawer-section">
                <h3>Productos</h3>
                <div className="drawer-items">
                  {seleccionado.detalles.map((detalle) => (
                    <div className="drawer-item" key={detalle.productoId}>
                      <span>
                        {detalle.nombre} · {formatearKg(detalle.cantidadKg)}
                      </span>
                      <strong>{formatearMoneda(detalle.subtotal)}</strong>
                    </div>
                  ))}
                </div>
                <div className="order-total-box">
                  <span>Total</span>
                  <strong>{formatearMoneda(seleccionado.total)}</strong>
                </div>
              </section>

              <section className="drawer-section">
                <h3>Pago</h3>
                <div className="drawer-payment">
                  <span className="table-pay">
                    {seleccionado.metodoPago === 'EFECTIVO' ? (
                      <Banknote size={16} />
                    ) : (
                      <Landmark size={16} />
                    )}
                    {seleccionado.metodoPago === 'EFECTIVO' ? 'Efectivo al recibir' : 'Transferencia'}
                  </span>
                  {seleccionado.metodoPago === 'TRANSFERENCIA' && (
                    <span
                      className={`badge ${
                        seleccionado.transferenciaVerificada ? 'badge-ENTREGADO' : 'badge-danger'
                      }`}
                    >
                      {seleccionado.transferenciaVerificada ? 'Verificada' : 'Pendiente'}
                    </span>
                  )}
                </div>
                {seleccionado.metodoPago === 'TRANSFERENCIA' &&
                  !seleccionado.transferenciaVerificada && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => void verificarTransferencia()}
                      disabled={Boolean(ocupado)}
                    >
                      {ocupado === 'transferencia' ? (
                        <Loader2 size={16} className="spin" />
                      ) : (
                        <CheckCircle2 size={16} />
                      )}
                      Verificar transferencia
                    </button>
                  )}
              </section>

              {seleccionado.estado !== 'ENTREGADO' && (
                <section className="drawer-section">
                  <h3>Repartidor</h3>
                  <p className="drawer-note">
                    Solo aparecen repartidores con turno activo.
                  </p>
                  <div className="drawer-field-row">
                    <label className="field">
                      <span className="label">Asignar a</span>
                      <select
                        className="input"
                        value={repartidorSel}
                        onChange={(evento) => setRepartidorSel(evento.target.value)}
                      >
                        <option value="">Selecciona un repartidor</option>
                        {repartidores.map((repartidor) => (
                          <option key={repartidor.usuarioId} value={repartidor.usuarioId}>
                            {repartidor.nombre}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => void asignarRepartidor()}
                      disabled={Boolean(ocupado)}
                    >
                      {ocupado === 'repartidor' ? (
                        <Loader2 size={16} className="spin" />
                      ) : (
                        <UserRound size={16} />
                      )}
                      Asignar
                    </button>
                  </div>
                  <p className="drawer-current">
                    Repartidor actual: <strong>{seleccionado.repartidor ?? 'Sin asignar'}</strong>
                  </p>
                </section>
              )}

              <section className="drawer-section">
                <h3>Cambiar estado</h3>
                {seleccionado.estado === 'ENTREGADO' ? (
                  <p className="drawer-note">
                    El pedido ya fue entregado. El repartidor confirmó la entrega y el cobro.
                  </p>
                ) : (
                  <>
                    <div className="drawer-actions">
                      {anterior && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => void cambiarEstado(anterior)}
                          disabled={Boolean(ocupado)}
                        >
                          Regresar a {etiquetaEstado[anterior]}
                        </button>
                      )}
                      {siguiente && siguiente !== 'ENTREGADO' && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => void cambiarEstado(siguiente)}
                          disabled={!puedeAvanzar || Boolean(ocupado)}
                        >
                          {ocupado === 'estado' ? (
                            <Loader2 size={16} className="spin" />
                          ) : (
                            <CheckCircle2 size={16} />
                          )}
                          Pasar a {etiquetaEstado[siguiente]}
                        </button>
                      )}
                    </div>

                    {verificarRuta && (
                      <p className="drawer-hint">
                        Para pasar a ruta necesitas asignar un repartidor
                        {seleccionado.metodoPago === 'TRANSFERENCIA'
                          ? ' y verificar la transferencia.'
                          : '.'}
                      </p>
                    )}

                    {siguiente === 'ENTREGADO' && (
                      <p className="drawer-hint">
                        La entrega debe confirmarla el repartidor desde su dispositivo.
                      </p>
                    )}
                  </>
                )}
              </section>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
