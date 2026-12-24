// The site's service worker: shows phone notifications sent by the backend (services/push.js),
// and opens the right page when one is tapped. It keeps nothing offline, so the site is never stale.
const at = (path) => new URL(path, self.registration.scope).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let news = {};
  try {
    news = event.data ? event.data.json() : {};
  } catch {
    news = { title: event.data?.text() };
  }
  event.waitUntil(
    self.registration.showNotification(news.title || 'GamingWeb', {
      body: news.body || '',
      tag: news.tag, // a newer message about the same match replaces the older one
      renotify: Boolean(news.tag),
      icon: at('icon-192.png'),
      badge: at('icon-192.png'),
      data: { url: news.url || at('./') }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || at('./');
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const tab = open.find((c) => c.url.startsWith(self.registration.scope));
    if (tab) {
      await tab.focus();
      return tab.navigate(url).catch(() => self.clients.openWindow(url));
    }
    return self.clients.openWindow(url);
  })());
});
