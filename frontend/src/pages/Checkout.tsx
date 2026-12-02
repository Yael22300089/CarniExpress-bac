import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Landmark,
  Loader2,
  LocateFixed,
  MapPin,
  Phone,
  ShieldCheck
} from 'lucide-react'
import { CargandoBloque } from '../components/CargandoPantalla'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { ApiError, api } from '../lib/api'
import { formatearKg, formatearMoneda, mapsUrl } from '../lib/format'
import type { Carrito as CarritoDto, MetodoPago } from '../types'

interface Coordenadas {
  latitud: number
  longitud: number
}

type EstadoGeo = 'inicial' | 'cargando' | 'listo' | 'error'

export function Checkout() {
  const navegar = useNavigate()
  const { usuario } = useAuth()
  const { fijarTotal } = useCart()

  const [carrito, setCarrito] = useState<CarritoDto | null>(null)
  const [cargando, setCargando] = useState(true)
  const [telefono, setTelefono] = useState(usuario?.telefono ?? '')
  const [referencia, setReferencia] = useState('')
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('EFECTIVO')
  const [coordenadas, setCoordenadas] = useState<Coordenadas | null>(null)
  const [estadoGeo, setEstadoGeo] = useState<EstadoGeo>('inicial')
  const [mensajeGeo, setMensajeGeo] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      setCarrito(await api.carrito())
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo cargar tu carrito.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const ubicar = () => {
    if (!('geolocation' in navigator)) {
      setEstadoGeo('error')
      setMensajeGeo('Tu dispositivo no permite obtener la ubicación.')
      return
    }

    setEstadoGeo('cargando')
    setMensajeGeo('')

    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        setCoordenadas({
          latitud: Number(posicion.coords.latitude.toFixed(6)),
          longitud: Number(posicion.coords.longitude.toFixed(6))
        })
        setEstadoGeo('listo')
        setMensajeGeo('Ubicación capturada. Puedes agregar una referencia para llegar más fácil.')
      },
      (fallo) => {
        setEstadoGeo('error')
        setMensajeGeo(
          fallo.code === fallo.PERMISSION_DENIED
            ? 'No autorizaste la ubicación. Escribe una referencia de tu domicilio.'
            : 'No pudimos obtener tu ubicación. Escribe una referencia de tu domicilio.'
        )
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    )
  }

  const confirmar = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    if (!/^\d{10}$/.test(telefono.trim())) {
      setError('El teléfono de contacto debe tener exactamente 10 dígitos.')
      return
    }

    if (referencia.trim().length < 5) {
      setError('Escribe una referencia del domicilio (calle, número o señas).')
      return
    }

    if (!carrito || carrito.productos.length === 0) {
      setError('Tu carrito está vacío.')
      return
    }

    setEnviando(true)
    try {
      const pedido = await api.crearPedido({
        latitud: coordenadas?.latitud ?? null,
        longitud: coordenadas?.longitud ?? null,
        referencia: referencia.trim(),
        telefono: telefono.trim(),
        metodoPago
      })
      fijarTotal(0)
      navegar(`/pedido/${pedido.id}/exito`, { replace: true })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo confirmar el pedido.')
    } finally {
      setEnviando(false)
    }
  }

  if (cargando) {
    return (
      <div className="page">
        <CargandoBloque mensaje="Preparando tu pedido…" />
      </div>
    )
  }

  if (!carrito || carrito.productos.length === 0) {
    return (
      <div className="page">
        <div className="empty-state">
          <ShieldCheck size={42} />
          <h3>No hay productos para confirmar</h3>
          <p>Agrega cortes a tu carrito antes de capturar los datos de entrega.</p>
          <Link to="/catalogo" className="btn btn-primary">
            Ir al catálogo <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <span className="eyebrow">Checkout</span>
          <h1 className="page-title">Confirmar pedido</h1>
          <p className="page-sub">
            Captura tu ubicación y método de pago. Revisaremos la disponibilidad al confirmar.
          </p>
        </div>
        <Link to="/carrito" className="btn btn-secondary">
          <ArrowLeft size={17} /> Volver al carrito
        </Link>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={confirmar}>
        <div className="checkout-layout">
          <div className="form-stack">
            <section className="card card-pad">
              <div className="section-head">
                <div>
                  <h2>Datos de entrega</h2>
                  <p>¿A dónde llevamos tu pedido?</p>
                </div>
                <MapPin size={20} />
              </div>

              <div className="form-stack">
                <label className="field">
                  <span className="label">Teléfono de contacto</span>
                  <span className="input-with-icon">
                    <Phone size={17} />
                    <input
                      className="input"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10 dígitos"
                      value={telefono}
                      onChange={(event) =>
                        setTelefono(event.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      required
                    />
                  </span>
                  <span className="field-hint">Lo usaremos para avisarte cuando llegue el repartidor.</span>
                </label>

                <label className="field">
                  <span className="label">Referencia del domicilio</span>
                  <textarea
                    className="textarea"
                    maxLength={500}
                    placeholder="Calle, número, color de fachada, entre calles o cualquier seña útil."
                    value={referencia}
                    onChange={(event) => setReferencia(event.target.value)}
                    required
                  />
                  <span className="field-hint">{referencia.length}/500 caracteres</span>
                </label>

                <div className="field">
                  <span className="label">Ubicación GPS (opcional)</span>
                  <div className="map-box">
                    <MapPin size={22} />
                    <div className="map-info">
                      {coordenadas ? (
                        <>
                          <strong>Ubicación capturada</strong>
                          <span>
                            {coordenadas.latitud.toFixed(5)}, {coordenadas.longitud.toFixed(5)}
                          </span>
                        </>
                      ) : (
                        <>
                          <strong>Comparte tu ubicación exacta</strong>
                          <span>Ayuda al repartidor a llegar más rápido.</span>
                        </>
                      )}
                    </div>
                    <div className="map-actions">
                      {coordenadas && (
                        <>
                          <a
                            className="btn btn-secondary btn-sm"
                            href={mapsUrl(coordenadas.latitud, coordenadas.longitud)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Ver mapa
                          </a>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setCoordenadas(null)
                              setEstadoGeo('inicial')
                              setMensajeGeo('')
                            }}
                          >
                            Quitar
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={ubicar}
                        disabled={estadoGeo === 'cargando'}
                      >
                        {estadoGeo === 'cargando' ? (
                          <Loader2 size={16} className="spin" />
                        ) : (
                          <LocateFixed size={16} />
                        )}
                        Usar mi ubicación
                      </button>
                    </div>
                  </div>
                  {mensajeGeo && (
                    <span
                      className={`field-hint${estadoGeo === 'error' ? ' field-hint-error' : ''}`}
                      role="status"
                    >
                      {mensajeGeo}
                    </span>
                  )}
                </div>
              </div>
            </section>

            <section className="card card-pad">
              <div className="section-head">
                <div>
                  <h2>Método de pago</h2>
                  <p>Elige cómo pagarás al recibir tu pedido.</p>
                </div>
                <ShieldCheck size={20} />
              </div>

              <div className="choice-grid" role="radiogroup" aria-label="Método de pago">
                <button
                  type="button"
                  role="radio"
                  aria-checked={metodoPago === 'EFECTIVO'}
                  className={`choice${metodoPago === 'EFECTIVO' ? ' active' : ''}`}
                  onClick={() => setMetodoPago('EFECTIVO')}
                >
                  <Banknote size={20} />
                  <span className="choice-text">
                    <strong>Efectivo</strong>
                    <span>Pagas al repartidor cuando recibas tu pedido.</span>
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={metodoPago === 'TRANSFERENCIA'}
                  className={`choice${metodoPago === 'TRANSFERENCIA' ? ' active' : ''}`}
                  onClick={() => setMetodoPago('TRANSFERENCIA')}
                >
                  <Landmark size={20} />
                  <span className="choice-text">
                    <strong>Transferencia</strong>
                    <span>El personal verifica tu comprobante antes de la entrega.</span>
                  </span>
                </button>
              </div>

              {metodoPago === 'TRANSFERENCIA' && (
                <p className="checkout-note">
                  Al confirmar, podrás enviar tu comprobante. El pedido se marca como verificado
                  cuando el personal lo revisa.
                </p>
              )}
            </section>
          </div>

          <aside className="card card-pad cart-summary">
            <h2 className="section-title">Tu pedido</h2>

            <div className="checkout-items">
              {carrito.productos.map((item) => (
                <div className="checkout-item" key={item.productoId}>
                  <img src={item.imagenUrl || '/logo.svg'} alt="" loading="lazy" />
                  <div>
                    <strong>{item.nombre}</strong>
                    <span>{formatearKg(item.cantidadKg)}</span>
                  </div>
                  <span>{formatearMoneda(item.subtotal)}</span>
                </div>
              ))}
            </div>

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
                <span>Entrega</span>
                <strong>Por confirmar</strong>
              </div>
            </div>

            <div className="total-row">
              <span>Total</span>
              <strong>{formatearMoneda(carrito.total)}</strong>
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={enviando}>
              {enviando ? <Loader2 size={18} className="spin" /> : <ShieldCheck size={18} />}
              {enviando ? 'Confirmando…' : 'Confirmar pedido'}
            </button>
            <p className="cart-note">
              Al confirmar aceptas que un repartidor se comunique contigo al teléfono indicado.
            </p>
          </aside>
        </div>
      </form>
    </div>
  )
}
