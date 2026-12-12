// 오사카 일정 앱 서비스워커: 화면과 앱 코드는 항상 네트워크 먼저, 끊겼을 때만 마지막 저장본
var C = 'osaka-v1';
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(C).then(function (c) { return c.addAll(['./', 'app.html', 'manifest.webmanifest', 'icon-192.png']).catch(function () {}); })); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
function keyOf(req) {
  var u = new URL(req.url);
  if (u.origin === location.origin) { if (/app\.html$/.test(u.pathname)) return new Request(u.origin + u.pathname); if (u.pathname.slice(-1) === '/') return new Request(u.origin + u.pathname); return req; }
  if (/script\.google(usercontent)?\.com/.test(u.host) && u.searchParams.get('api') === 'doc') return new Request('https://doc.cache/osaka-doc');
  return req;
}
function netFirst(req) {
  var k = keyOf(req);
  return fetch(req).then(function (res) {
    if (res && (res.ok || res.type === 'opaque')) { var cp = res.clone(); caches.open(C).then(function (c) { c.put(k, cp); }); }
    return res;
  }).catch(function () { return caches.match(k).then(function (m) { return m || Response.error(); }); });
}
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.origin === location.origin) { e.respondWith(netFirst(req)); return; }
  if (/script\.google\.com/.test(u.host) && u.searchParams.get('api') === 'doc') { e.respondWith(netFirst(req)); return; }
  if (/unpkg\.com|cdn\.jsdelivr\.net/.test(u.host)) { e.respondWith(caches.match(req).then(function (m) { return m || fetch(req).then(function (res) { var cp = res.clone(); caches.open(C).then(function (c) { c.put(req, cp); }); return res; }); })); }
});
