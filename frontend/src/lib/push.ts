import { api } from './api'

function base64AArreglo(base64: string) {
  const relleno = '='.repeat((4 - (base64.length % 4)) % 4)
  const normalizado = (base64 + relleno).replace(/-/g, '+').replace(/_/g, '/')
  const crudo = window.atob(normalizado)
  const bytes = new Uint8Array(crudo.length)
  for (let i = 0; i < crudo.length; i += 1) bytes[i] = crudo.charCodeAt(i)
  return bytes
}

export function soportaNotificaciones() {
  return (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export async function notificacionesActivas() {
  if (!soportaNotificaciones() || Notification.permission !== 'granted') return false

  try {
    const registro = await navigator.serviceWorker.ready
    const suscripcion = await registro.pushManager.getSubscription()
    return Boolean(suscripcion)
  } catch {
    return false
  }
}

export async function activarNotificaciones() {
  if (!soportaNotificaciones()) {
    throw new Error('Tu navegador no soporta notificaciones push.')
  }

  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') {
    throw new Error('Debes permitir las notificaciones para recibir avisos de tu pedido.')
  }

  const registro = await navigator.serviceWorker.ready
  let suscripcion = await registro.pushManager.getSubscription()

  if (!suscripcion) {
    const { publicKey } = await api.clavePush()
    suscripcion = await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64AArreglo(publicKey)
    })
  }

  await api.suscribirPush(suscripcion.toJSON())
}
