export type Rol = 'CLIENTE' | 'EMPLEADO' | 'REPARTIDOR' | 'ADMIN'

export type EstadoPedido = 'RECIBIDO' | 'PREPARACION' | 'RUTA' | 'ENTREGADO'

export type MetodoPago = 'EFECTIVO' | 'TRANSFERENCIA'

export interface Usuario {
  id: number
  nombre: string
  correo: string
  telefono: string
  rol: Rol
}

export interface Sesion {
  token: string
  expiraUtc: string
  usuario: Usuario
}

export interface Producto {
  id: number
  nombre: string
  descripcion: string
  categoria: string
  precioPorKg: number
  imagenUrl: string
  existenciaKg: number
  disponible: boolean
  puedeAgregar?: boolean
  estado?: string
}

export interface CarritoItem {
  productoId: number
  nombre: string
  cantidadKg: number
  precioPorKg: number
  subtotal: number
  imagenUrl?: string
}

export interface Carrito {
  productos: CarritoItem[]
  totalProductos: number
  totalKg: number
  total: number
}

export interface PedidoDetalle {
  productoId: number
  nombre: string
  cantidadKg: number
  precioPorKg: number
  subtotal: number
}

export interface PedidoEvento {
  estado: EstadoPedido
  fechaUtc: string
}

export interface Pedido {
  id: number
  folio: string
  clienteId: number
  cliente?: string
  creadoUtc: string
  estado: EstadoPedido
  total: number
  metodoPago: MetodoPago
  transferenciaVerificada: boolean
  efectivoCobrado: boolean
  entregadoUtc?: string | null
  latitud?: number | null
  longitud?: number | null
  referencia: string
  telefono: string
  repartidorId?: number | null
  repartidor?: string | null
  asignadoUtc?: string | null
  detalles: PedidoDetalle[]
  eventos: PedidoEvento[]
}

export interface PanelPedidos {
  contadores: Record<EstadoPedido, number>
  pedidos: Pedido[]
}

export interface Repartidor {
  usuarioId: number
  nombre: string
}

export interface CrearPedidoRequest {
  latitud: number | null
  longitud: number | null
  referencia: string
  telefono: string
  metodoPago: MetodoPago
}

export interface RegistroRequest {
  nombre: string
  correo: string
  telefono: string
  contrasena: string
}
