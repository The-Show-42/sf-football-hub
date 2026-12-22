// S&F Football hub service worker.
// Makes the hub installable and lets it open without a connection.
// League data and the page itself always come from the network first, so the hub shows the newest numbers;
// the saved copy is only used when the network is slow or missing.
const CACHE = "sff-2";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("sff-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const sameOrigin = u => u.origin === self.location.origin;
const isData = u => sameOrigin(u) && /\/data\/[^/]+\.json$/.test(u.pathname);
const isFont = u => u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
const keyFor = (req, u) => isData(u) || req.mode === "navigate" ? u.origin + u.pathname : req.url;

async function save(key, res, u) {
  if (!res || !(res.ok || res.type === "opaque")) return;
  const c = await caches.open(CACHE);
  // one saved copy per file: drop older ?v= versions of the same path
  if (u.search && sameOrigin(u)) { const old = await c.keys(); await Promise.all(old.filter(r => { const o = new URL(r.url); return o.origin === u.origin && o.pathname === u.pathname && r.url !== key; }).map(r => c.delete(r))); }
  await c.put(key, res);
}
async function networkFirst(req, u) {
  const key = keyFor(req, u), c = await caches.open(CACHE), hit = await c.match(key);
  const net = fetch(req).then(res => { save(key, res.clone(), u); return res; });
  if (!hit) return net;
  const slow = new Promise(r => setTimeout(() => r(null), 5000));
  try { return (await Promise.race([net, slow])) || hit; } catch (err) { return hit; }
}
async function cacheFirstRefresh(req, u) {
  const c = await caches.open(CACHE), hit = await c.match(req.url);
  const net = fetch(req).then(res => { save(req.url, res.clone(), u); return res; }).catch(() => hit);
  return hit || net;
}
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (!sameOrigin(u) && !isFont(u)) return;
  if (sameOrigin(u) && u.pathname.endsWith("/sw.js")) return;
  if (req.mode === "navigate" || isData(u)) e.respondWith(networkFirst(req, u));
  else e.respondWith(cacheFirstRefresh(req, u));
});
// the page tells us what it loaded on first visit, so the very first install already works offline
self.addEventListener("message", e => {
  const d = e.data || {}; if (d.type !== "warm" || !Array.isArray(d.urls)) return;
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(d.urls.map(async url => {
    try { const u = new URL(url); if (!sameOrigin(u) && !isFont(u)) return;
      const key = isData(u) ? u.origin + u.pathname : url;
      if (await c.match(key)) return;
      const res = await fetch(url, sameOrigin(u) ? {} : {mode: "no-cors"}); await save(key, res, u); } catch (err) {}
  }))));
});

// phone alerts
const badge = n => { try { if (typeof n !== "number" || !self.navigator.setAppBadge) return; return (n > 0 ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge()).catch(() => {}); } catch (err) {} };
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  e.waitUntil(self.registration.showNotification(d.title || "S&F Football", {body: d.body || "", tag: d.tag || undefined, icon: "img/app-192.png?v=4", badge: "img/icon-48.png?v=3", data: {url: d.url || ""}}).then(() => badge(d.badge)));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const u = String((e.notification.data || {}).url || ""), url = new URL("./" + (/^#[a-z-]*$/.test(u) ? u : ""), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(cs => { const c = cs.find(c => c.url.startsWith(self.registration.scope)); if (c) return c.focus().then(() => c.postMessage({type: "go", url})); return self.clients.openWindow(url); }));
});
