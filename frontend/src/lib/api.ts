import type {
  Carrito,
  CrearPedidoRequest,
  EstadoPedido,
  PanelPedidos,
  Pedido,
  Producto,
  RegistroRequest,
  Repartidor,
  Sesion,
  Usuario
} from '../types'

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5134').replace(/\/$/, '')

const TOKEN_KEY = 'carniexpress.token'
const USER_KEY = 'carniexpress.usuario'

export class ApiError extends Error {
  status: number
  payload: unknown

  constructor(message: string, status: number, payload: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export function guardarSesion(sesion: Sesion) {
  localStorage.setItem(TOKEN_KEY, sesion.token)
  localStorage.setItem(USER_KEY, JSON.stringify(sesion.usuario))
}

export function limpiarSesion() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function leerToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function leerUsuario(): Usuario | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as Usuario
  } catch {
    return null
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const token = leerToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Revisa tu conexión.', 0, null)
  }

  const text = await response.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event('carniexpress:sesion-expirada'))
    }

    const body = data as Record<string, unknown> | null
    const mensaje =
      (body && typeof body.mensaje === 'string' && body.mensaje) ||
      (body && typeof body.title === 'string' && body.title) ||
      (typeof data === 'string' && data) ||
      'Ocurrió un error inesperado'

    throw new ApiError(mensaje, response.status, data)
  }

  return data as T
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body)
})

export const api = {
  // Autenticación
  login: (correo: string, contrasena: string) =>
    request<Sesion>('/api/auth/login', json({ correo, contrasena })),

  registro: (datos: RegistroRequest) => request<Sesion>('/api/registro', json(datos)),

  cerrarSesion: () => request<{ mensaje: string }>('/api/sesion/cerrar', { method: 'POST' }),

  // Perfil
  perfil: () => request<Usuario>('/api/perfil'),

  actualizarPerfil: (nombre: string, telefono: string) =>
    request<{ mensaje: string; usuario: Usuario }>('/api/perfil', {
      ...json({ nombre, telefono }),
      method: 'PUT'
    }),

  // Catálogo
  catalogo: () => request<Producto[]>('/api/catalogo'),

  producto: (id: number) =>
    request<{ mensaje: string; producto: Producto }>(`/api/catalogo/${id}`),

  // Carrito
  carrito: () => request<Carrito>('/api/carrito'),

  indicadorCarrito: () => request<{ totalProductos: number }>('/api/carrito/indicador'),

  agregarAlCarrito: (productoId: number, cantidadKg: number) =>
    request<{ mensaje: string; carrito: Carrito }>(
      '/api/carrito/productos',
      json({ productoId, cantidadKg })
    ),

  aumentarCantidad: (productoId: number) =>
    request<{ mensaje: string; carrito: Carrito }>(
      `/api/carrito/productos/${productoId}/aumentar`,
      { method: 'PATCH' }
    ),

  disminuirCantidad: (productoId: number) =>
    request<{ mensaje: string; carrito: Carrito }>(
      `/api/carrito/productos/${productoId}/disminuir`,
      { method: 'PATCH' }
    ),

  eliminarDelCarrito: (productoId: number) =>
    request<{ mensaje: string; carrito: Carrito }>(
      `/api/carrito/productos/${productoId}?confirmar=true`,
      { method: 'DELETE' }
    ),

  desgloseCarrito: () => request<Carrito>('/api/carrito/desglose'),

  // Pedidos
  crearPedido: (datos: CrearPedidoRequest) =>
    request<{ id: number; folio: string; total: number; metodoPago: string; estado: EstadoPedido }>(
      '/api/pedidos',
      json(datos)
    ),

  misPedidos: () => request<Pedido[]>('/api/pedidos/mios'),

  pedido: (id: number) => request<Pedido>(`/api/pedidos/${id}`),

  panel: (estado?: EstadoPedido | null) =>
    request<PanelPedidos>(`/api/pedidos/dashboard${estado ? `?estado=${estado}` : ''}`),

  cambiarEstado: (id: number, estado: EstadoPedido, confirmarRetroceso = false) =>
    request<Pedido>(`/api/pedidos/${id}/estado`, {
      ...json({ estado, confirmarRetroceso }),
      method: 'PATCH'
    }),

  repartidores: () => request<Repartidor[]>('/api/pedidos/repartidores'),

  asignarRepartidor: (id: number, repartidorId: number) =>
    request<{ mensaje: string }>(
      `/api/pedidos/${id}/repartidor`,
      { ...json({ repartidorId }), method: 'PATCH' }
    ),

  verificarTransferencia: (id: number) =>
    request<{ mensaje: string }>(`/api/pedidos/${id}/verificar-transferencia`, {
      method: 'PATCH'
    }),

  entregas: () => request<Pedido[]>('/api/pedidos/entregas'),

  entregar: (id: number, efectivoCobrado: boolean) =>
    request<Pedido>(`/api/pedidos/${id}/entregar`, {
      ...json({ efectivoCobrado }),
      method: 'PATCH'
    }),

  miTurno: () => request<{ activo: boolean }>('/api/pedidos/turno'),

  cambiarTurno: (activo: boolean) =>
    request<{ activo: boolean }>('/api/pedidos/turno', {
      ...json(activo),
      method: 'PATCH'
    }),

  // Notificaciones
  clavePush: () => request<{ publicKey: string }>('/api/push/clave-publica'),

  suscribirPush: (suscripcion: PushSubscriptionJSON) =>
    request<{ mensaje: string }>('/api/pedidos/push/suscripcion', json(suscripcion))
}
