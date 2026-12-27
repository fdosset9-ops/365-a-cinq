// Travaille en arrière-plan : reçoit les notifs et garde l'app ouvrable sans réseau.
const COQUE = 'c365-coque-7', ICI = self.registration.scope;
const FICHIERS = ['./', 'style.css', 'config.js', 'dessins.js', 'demo.js', 'serveur.js', 'app.js', 'camera.js', 'supabase.js', 'manifest.webmanifest', 'icone-192.png', 'police-titre.woff2', 'police-chiffres.woff2', 'police-texte.woff2'];
// Un fichier manquant ne doit jamais empêcher l'installation : sans elle, aucune notif
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(COQUE).then(c => Promise.all(FICHIERS.map(f => c.add(f).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  // On ne touche qu'à nos propres boîtes : une autre app peut vivre à la même adresse
  for (const k of await caches.keys()) if (k.startsWith('c365-coque-') && k !== COQUE) await caches.delete(k);
  await clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = e.request.url; if (e.request.method !== 'GET') return;
  if (!u.startsWith(ICI) || u.endsWith('version.json')) return;
  e.respondWith((async () => { const c = await caches.open(COQUE);
    try { const r = await fetch(e.request, e.request.mode === 'navigate' ? undefined : { cache: 'no-cache' }); if (r.ok) e.waitUntil(c.put(e.request, r.clone())); return r; }
    catch (x) { return await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('./')) || Response.error(); } })());
});
self.addEventListener('push', e => {
  let n = {}; try { n = e.data.json().notification || {}; } catch (x) { /* message illisible : on affiche quand même quelque chose */ }
  e.waitUntil(Promise.all([
    self.registration.showNotification(n.title || '365 à cinq', { body: n.body || 'Du nouveau dans la bande.', tag: n.tag || 'info', renotify: true, icon: 'icone-192.png', badge: 'icone-badge.png', lang: 'fr' }),
    self.navigator.setAppBadge ? self.navigator.setAppBadge().catch(() => {}) : 0,
    clients.matchAll({ type: 'window' }).then(l => l.forEach(c => c.postMessage('maj')))
  ]));
});
self.addEventListener('notificationclick', e => { e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l.find(x => x.url.startsWith(ICI)); return c ? c.focus() : clients.openWindow(ICI); })); });
