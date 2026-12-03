import type { EstadoPedido } from '../types'

const moneda = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2
})

const numero = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
})

const fechaHora = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit'
})

const fecha = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'long',
  year: 'numeric'
})

export const formatearMoneda = (valor: number) => moneda.format(valor)

export const formatearKg = (valor: number) => `${numero.format(valor)} kg`

export const formatearFechaHora = (iso: string) => fechaHora.format(new Date(iso))

export const formatearFecha = (iso: string) => fecha.format(new Date(iso))

export const etiquetaEstado: Record<EstadoPedido, string> = {
  RECIBIDO: 'Recibido',
  PREPARACION: 'En preparación',
  RUTA: 'En ruta',
  ENTREGADO: 'Entregado'
}

export const pasosEstado: EstadoPedido[] = ['RECIBIDO', 'PREPARACION', 'RUTA', 'ENTREGADO']

export function indiceEstado(estado: EstadoPedido) {
  return pasosEstado.indexOf(estado)
}

export function mapsUrl(latitud: number, longitud: number) {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitud},${longitud}`
}
