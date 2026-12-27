/* ऐप बंद हो तब भी आने वाली सूचनाएँ। vite का sw.js इसे importScripts से जोड़ता है। */
self.addEventListener('push', (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {
    d = {};
  }
  event.waitUntil(
    self.registration.showNotification(d.title || 'AstroPI', { body: d.body || '', tag: d.tag || 'astropi', icon: '/pwa-192x192.png', badge: '/pwa-192x192.png', lang: 'hi', data: { url: d.url || '/' } }),
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((all) => {
      const open = all.find((c) => new URL(c.url).origin === url.origin);
      if (open) return open.focus().then((c) => (url.pathname !== '/' && c && c.navigate ? c.navigate(url.href).catch(() => c) : c));
      return self.clients.openWindow(url.href);
    }),
  );
});
