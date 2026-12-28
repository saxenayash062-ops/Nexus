/* Flat Rota service worker — notifications module (24 Dec 2026).
   Versioned cache: bump SW_VERSION with each release. Strategy is
   network-first for the app shell so updates are never stuck behind a
   stale cache; cache is only an offline fallback. Push payloads are
   standard Web Push JSON: {title, body, url, tag}. Every push shows a
   visible notification (required on iOS). */
var SW_VERSION = "2026-12-28-soft-bento-4";
var CACHE = "flat-rota-" + SW_VERSION;

var PRECACHE = ["./", "./index.html", "./app.css?v=" + SW_VERSION,
  "./app.js?v=" + SW_VERSION, "./manifest.json", "./icon.svg",
  "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(PRECACHE.map(function (u) {
      return c.add(u).catch(function () { /* one miss must not block install */ });
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // sheet/GIF/media: network only
  /* App shell: network-first (never stale). Static assets (icons,
     manifest): stale-while-revalidate for instant repeat loads. */
  var isShell = url.pathname.endsWith("/") || url.pathname.endsWith("index.html");
  if (!isShell) {
    event.respondWith(caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    }));
    return;
  }
  event.respondWith(
    fetch(req,{cache:"no-store"}).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || caches.match("./index.html");
      });
    })
  );
});

self.addEventListener("push", function (event) {
  var raw = {};
  try { raw = event.data ? event.data.json() : {}; } catch (e) {
    raw = { title: "Flat Rota", body: event.data ? event.data.text() : "" };
  }
  /* Accept both plain {title,body,url,tag} and FCM payloads
     {notification:{title,body}, data:{url,tag,type}}. */
  var data = Object.assign({}, raw.data || {}, raw.notification || {}, raw);
  delete data.notification; delete data.data;
  var title = data.title || "Flat Rota";
  var options = {
    body: data.body || "",
    icon: "icon.svg",
    badge: "icon.svg",
    tag: data.tag || "flat-rota",
    renotify: !!data.tag,
    silent: false,
    vibrate: [120, 60, 120],
    data: { url: data.url || "./" }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var target = (event.notification.data && event.notification.data.url) || "./";
  var absolute = new URL(target, self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.indexOf(self.registration.scope) === 0 && "focus" in list[i]) {
          if ("navigate" in list[i]) list[i].navigate(absolute);
          return list[i].focus();
        }
      }
      return self.clients.openWindow(absolute);
    })
  );
});
