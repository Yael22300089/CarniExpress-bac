import { Loader2 } from 'lucide-react'

export function CargandoPantalla({ mensaje = 'Cargando…' }: { mensaje?: string }) {
  return (
    <div className="loading-screen">
      <img src="/logo.svg" alt="" className="loading-logo" />
      <div className="loading-text">
        <Loader2 size={18} className="spin" />
        <span>{mensaje}</span>
      </div>
    </div>
  )
}

export function CargandoBloque({ mensaje = 'Cargando…' }: { mensaje?: string }) {
  return (
    <div className="loading-block">
      <Loader2 size={20} className="spin" />
      <span>{mensaje}</span>
    </div>
  )
}
