// Schmaus Haus service worker: keeps the app shell on the phone so the installed app opens fast
// and still opens without a connection. Live data (Firestore) and Google sign-in never go through
// this cache: Firebase handles those itself, and Firestore keeps its own offline copy.
const CACHE = "schmaus-haus-v4";
// The page is stored as "./" only: Cloudflare redirects index.html to "./", and browsers refuse a stored redirect.
const SHELL = [
  "./",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
  "./fonts/bagel-fat-one.woff2",
];
// The Firebase SDK files have the version in their address, so a cached copy never goes stale.
const SDK = /^https:\/\/www\.gstatic\.com\/firebasejs\//;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  // Only our own files under this folder, and the Firebase SDK. Everything else (Firestore,
  // sign-in, Google APIs) goes straight to the network as if there were no service worker.
  if (sameOrigin && !url.pathname.startsWith(new URL("./", self.registration.scope).pathname)) return;
  if (!sameOrigin && !SDK.test(req.url)) return;

  if (req.mode === "navigate" || (sameOrigin && /\/(index\.html)?$/.test(url.pathname))) {
    // The page itself: network first, so updates show up straight away; the cached copy when offline.
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put("./", copy));
          }
          return res;
        })
        .catch(() => caches.match("./", { ignoreSearch: true })),
    );
    return;
  }

  // Icons, the title font, the manifest and the SDK: from the cache, fetched and stored the first time.
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === "opaque") {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    })),
  );
});

// ---------- push notifications ----------
// Off unless someone switches them on in the app (Menü → Benachrichtigungen). The GitHub Actions job
// (notify/send.mjs) sends data-only messages through Firebase Cloud Messaging; we show them here, so
// they look the same on every phone. The text is already in the phone's language.
self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { data: { body: event.data?.text() } }; }
  const d = payload.data || payload.notification || payload;
  event.waitUntil(self.registration.showNotification(d.title || "Schmaus Haus", {
    body: d.body || "",
    tag: d.tag || undefined,
    icon: "icons/icon-192.png",
    badge: "icons/icon-192.png",
    data: { url: d.url || "./#home" },
  }));
});

// Tapping a notification opens the app on the right page (or brings the open app to the front).
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "./#home", self.registration.scope).href;
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of open) {
      if (c.url.startsWith(self.registration.scope)) {
        await c.focus();
        return c.navigate ? c.navigate(url).catch(() => {}) : undefined;
      }
    }
    return self.clients.openWindow(url);
  })());
});
