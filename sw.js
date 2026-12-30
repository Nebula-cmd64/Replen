// Service worker: lets phones install Replen to the home screen and shows its notifications.
// It does not cache anything, so everyone always gets the latest version.
const SW_VERSION = '2.16';
self.addEventListener('install', () => self.skipWaiting());
// The app asks which version is running (used by the notification check)
self.addEventListener('message', e => { if (e.data === 'replen-sw-version' && e.ports[0]) e.ports[0].postMessage(SW_VERSION); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request));
});
// Tapping a notification opens Replen (or brings it to the front if it's already open)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
// A notification sent by the Replen sender (arrives even when Replen is closed)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: 'Replen', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(Promise.resolve().then(() => {
    // Always show it – also while Replen is open on screen
    return self.registration.showNotification(d.title || 'Replen', {
      body: d.body || '', tag: d.tag || 'replen', renotify: true,
      icon: 'icon-192.png', badge: 'badge-96.png', vibrate: [120, 60, 120],
      data: { url: self.registration.scope }
    });
  }));
});
