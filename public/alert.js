// Shows the admins' notice that an inscription has come in. It keeps nothing and touches no other request of the site.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('push', (event) =>
  event.waitUntil(
    self.registration.showNotification('மதில்', {
      body: 'புதிய கல்வெட்டு ஒப்புதலுக்குக் காத்திருக்கிறது',
      icon: 'icon-192.png',
      tag: 'stone',
      renotify: true,
      lang: 'ta',
    }),
  ),
)
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const panel = new URL('./#/admin/stones', self.registration.scope).href
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      // A page with something half written must not be led away: only one already in the panel's list is used
      const there = open.find(({ url }) => url === panel)
      return there ? there.focus() : self.clients.openWindow(panel)
    })(),
  )
})
