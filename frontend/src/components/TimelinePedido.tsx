import { Bike, ChefHat, ClipboardCheck, PackageCheck } from 'lucide-react'
import { etiquetaEstado, formatearFechaHora, indiceEstado, pasosEstado } from '../lib/format'
import type { EstadoPedido, Pedido } from '../types'

const iconos: Record<EstadoPedido, typeof ClipboardCheck> = {
  RECIBIDO: ClipboardCheck,
  PREPARACION: ChefHat,
  RUTA: Bike,
  ENTREGADO: PackageCheck
}

const descripciones: Record<EstadoPedido, string> = {
  RECIBIDO: 'Registramos tu pedido y reservamos tus cortes.',
  PREPARACION: 'Estamos pesando y empacando tu carne.',
  RUTA: 'Tu pedido va en camino con el repartidor.',
  ENTREGADO: 'Recibiste tu pedido. ¡Buen provecho!'
}

export function TimelinePedido({ pedido }: { pedido: Pedido }) {
  const actual = indiceEstado(pedido.estado)
  const fechas = new Map(pedido.eventos.map((evento) => [evento.estado, evento.fechaUtc]))

  return (
    <ol className="timeline">
      {pasosEstado.map((estado, indice) => {
        const Icono = iconos[estado]
        const fecha = fechas.get(estado)
        const hecho = indice <= actual
        const activo = indice === actual && pedido.estado !== 'ENTREGADO'

        return (
          <li
            key={estado}
            className={`timeline-step${hecho ? ' hecho' : ''}${activo ? ' activo' : ''}`}
            aria-current={activo ? 'step' : undefined}
          >
            <div className="timeline-dot">
              <Icono size={17} />
            </div>
            <div className="timeline-info">
              <h3>{etiquetaEstado[estado]}</h3>
              <p>{descripciones[estado]}</p>
              <span className="timeline-time">
                {fecha ? formatearFechaHora(fecha) : indice > actual ? 'Pendiente' : ''}
              </span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
