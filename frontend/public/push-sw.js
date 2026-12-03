/* Manejadores de notificaciones push para la PWA de CarniExpress. */

self.addEventListener('push', (event) => {
  let datos = {}

  try {
    datos = event.data ? event.data.json() : {}
  } catch {
    datos = { title: 'CarniExpress', body: event.data ? event.data.text() : '' }
  }

  const titulo = datos.title || 'CarniExpress'
  const opciones = {
    body: datos.body || 'Tienes una actualización de tu pedido.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: 'carniexpress-pedido',
    renotify: true,
    data: { url: datos.url || '/' }
  }

  event.waitUntil(self.registration.showNotification(titulo, opciones))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const destino = new URL(event.notification.data?.url || '/', self.location.origin).href

  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((ventanas) => {
        for (const ventana of ventanas) {
          if (ventana.url === destino && 'focus' in ventana) return ventana.focus()
        }
        return clients.openWindow(destino)
      })
  )
})
