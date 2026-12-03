import { etiquetaEstado } from '../lib/format'
import type { EstadoPedido } from '../types'

export function EstadoBadge({ estado }: { estado: EstadoPedido }) {
  return <span className={`badge badge-${estado}`}>{etiquetaEstado[estado]}</span>
}
