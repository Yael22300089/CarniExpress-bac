import { useEffect, useState } from 'react'
import { BellOff, BellRing, CheckCircle2, Loader2 } from 'lucide-react'
import { useToast } from '../context/ToastContext'
import { activarNotificaciones, notificacionesActivas, soportaNotificaciones } from '../lib/push'

export function TarjetaNotificaciones() {
  const { mostrarToast } = useToast()
  const soportado = soportaNotificaciones()
  const [activas, setActivas] = useState(false)
  const [activando, setActivando] = useState(false)

  useEffect(() => {
    let vigente = true
    if (soportado) {
      void notificacionesActivas().then((valor) => {
        if (vigente) setActivas(valor)
      })
    }
    return () => {
      vigente = false
    }
  }, [soportado])

  const activar = async () => {
    setActivando(true)
    try {
      await activarNotificaciones()
      setActivas(true)
      mostrarToast('Avisos activados. Te avisaremos cuando tu pedido avance.', 'exito')
    } catch (error) {
      mostrarToast(
        error instanceof Error ? error.message : 'No se pudieron activar los avisos.',
        'error'
      )
    } finally {
      setActivando(false)
    }
  }

  if (!soportado) {
    return (
      <div className="notify-card inactiva">
        <span className="notify-icon">
          <BellOff size={21} />
        </span>
        <div className="notify-text">
          <strong>Tu navegador no soporta avisos push</strong>
          <p>Puedes revisar el avance de tu pedido desde esta pantalla cuando quieras.</p>
        </div>
      </div>
    )
  }

  if (activas) {
    return (
      <div className="notify-card activa">
        <span className="notify-icon">
          <CheckCircle2 size={21} />
        </span>
        <div className="notify-text">
          <strong>Avisos activados</strong>
          <p>Te notificaremos cuando tu pedido cambie de etapa.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="notify-card">
      <span className="notify-icon">
        <BellRing size={21} />
      </span>
      <div className="notify-text">
        <strong>Recibe avisos de tu pedido</strong>
        <p>Activa las notificaciones para saber cuando tu pedido esté en ruta o entregado.</p>
      </div>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() => void activar()}
        disabled={activando}
      >
        {activando ? <Loader2 size={15} className="spin" /> : <BellRing size={15} />}
        {activando ? 'Activando…' : 'Activar avisos'}
      </button>
    </div>
  )
}
