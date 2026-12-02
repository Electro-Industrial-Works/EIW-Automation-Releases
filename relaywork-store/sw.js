const PREFIX = "eiw-relaywork-store-cache-";
const CACHE = PREFIX + "cea3ab3ca93d1ba2";
const FILES = [
  "./EIW_RelayWork_2.4.html",
  "./help/assets/ai-en/drawing.png",
  "./help/assets/ai-en/prompt.png",
  "./help/assets/ai-en/requirements.png",
  "./help/assets/ai-en/result.png",
  "./help/assets/ai-en/run.png",
  "./help/assets/ai-vi/drawing.png",
  "./help/assets/ai-vi/prompt.png",
  "./help/assets/ai-vi/requirements.png",
  "./help/assets/ai-vi/result.png",
  "./help/assets/ai-vi/run.png",
  "./help/assets/diagrams-en/01-1.png",
  "./help/assets/diagrams-en/02-1.png",
  "./help/assets/diagrams-en/03-1.png",
  "./help/assets/diagrams-en/04-1.png",
  "./help/assets/diagrams-en/05-1.png",
  "./help/assets/diagrams-en/06-1.png",
  "./help/assets/diagrams-en/07-1.png",
  "./help/assets/diagrams-en/08-1.png",
  "./help/assets/diagrams-en/09-1.png",
  "./help/assets/diagrams-en/10-1.png",
  "./help/assets/diagrams-en/11-1.png",
  "./help/assets/diagrams-en/12-1.png",
  "./help/assets/diagrams-en/13-1.png",
  "./help/assets/diagrams-en/14-1.png",
  "./help/assets/diagrams-en/15-1.png",
  "./help/assets/diagrams-en/16-1.png",
  "./help/assets/diagrams-en/17-1.png",
  "./help/assets/diagrams-en/18-1.png",
  "./help/assets/diagrams-en/19-1.png",
  "./help/assets/diagrams-en/20-1.png",
  "./help/assets/diagrams-en/20-2.png",
  "./help/assets/diagrams-vi/01-1.png",
  "./help/assets/diagrams-vi/02-1.png",
  "./help/assets/diagrams-vi/03-1.png",
  "./help/assets/diagrams-vi/04-1.png",
  "./help/assets/diagrams-vi/05-1.png",
  "./help/assets/diagrams-vi/06-1.png",
  "./help/assets/diagrams-vi/07-1.png",
  "./help/assets/diagrams-vi/08-1.png",
  "./help/assets/diagrams-vi/09-1.png",
  "./help/assets/diagrams-vi/10-1.png",
  "./help/assets/diagrams-vi/11-1.png",
  "./help/assets/diagrams-vi/12-1.png",
  "./help/assets/diagrams-vi/13-1.png",
  "./help/assets/diagrams-vi/14-1.png",
  "./help/assets/diagrams-vi/15-1.png",
  "./help/assets/diagrams-vi/16-1.png",
  "./help/assets/diagrams-vi/17-1.png",
  "./help/assets/diagrams-vi/18-1.png",
  "./help/assets/diagrams-vi/19-1.png",
  "./help/assets/diagrams-vi/20-1.png",
  "./help/assets/diagrams-vi/20-2.png",
  "./help/assets/symbols/0-0.svg",
  "./help/assets/symbols/0-1.svg",
  "./help/assets/symbols/0-2.svg",
  "./help/assets/symbols/0-3.svg",
  "./help/assets/symbols/0-4.svg",
  "./help/assets/symbols/0-5.svg",
  "./help/assets/symbols/1-0.svg",
  "./help/assets/symbols/1-1.svg",
  "./help/assets/symbols/1-10.svg",
  "./help/assets/symbols/1-11.svg",
  "./help/assets/symbols/1-12.svg",
  "./help/assets/symbols/1-13.svg",
  "./help/assets/symbols/1-14.svg",
  "./help/assets/symbols/1-15.svg",
  "./help/assets/symbols/1-16.svg",
  "./help/assets/symbols/1-2.svg",
  "./help/assets/symbols/1-3.svg",
  "./help/assets/symbols/1-4.svg",
  "./help/assets/symbols/1-5.svg",
  "./help/assets/symbols/1-6.svg",
  "./help/assets/symbols/1-7.svg",
  "./help/assets/symbols/1-8.svg",
  "./help/assets/symbols/1-9.svg",
  "./help/assets/symbols/2-0.svg",
  "./help/assets/symbols/2-1.svg",
  "./help/assets/symbols/2-2.svg",
  "./help/assets/symbols/2-3.svg",
  "./help/assets/symbols/2-4.svg",
  "./help/assets/symbols/2-5.svg",
  "./help/assets/symbols/2-6.svg",
  "./help/assets/symbols/2-7.svg",
  "./help/assets/symbols/2-8.svg",
  "./help/assets/symbols/2-9.svg",
  "./help/assets/symbols/3-0.svg",
  "./help/assets/symbols/3-1.svg",
  "./help/assets/symbols/3-2.svg",
  "./help/assets/symbols/3-3.svg",
  "./help/assets/symbols/3-4.svg",
  "./help/assets/symbols/3-5.svg",
  "./help/assets/symbols/3-6.svg",
  "./help/assets/symbols/4-0.svg",
  "./help/assets/symbols/5-0.svg",
  "./help/assets/symbols/5-1.svg",
  "./help/assets/symbols/5-10.svg",
  "./help/assets/symbols/5-11.svg",
  "./help/assets/symbols/5-12.svg",
  "./help/assets/symbols/5-2.svg",
  "./help/assets/symbols/5-3.svg",
  "./help/assets/symbols/5-4.svg",
  "./help/assets/symbols/5-5.svg",
  "./help/assets/symbols/5-6.svg",
  "./help/assets/symbols/5-7.svg",
  "./help/assets/symbols/5-8.svg",
  "./help/assets/symbols/5-9.svg",
  "./help/assets/symbols/6-0.svg",
  "./help/assets/symbols/6-1.svg",
  "./help/assets/symbols/6-2.svg",
  "./help/assets/symbols/6-3.svg",
  "./help/assets/symbols/6-4.svg",
  "./help/assets/symbols/7-0.svg",
  "./help/assets/symbols/7-1.svg",
  "./help/assets/symbols/7-2.svg",
  "./help/assets/symbols/7-3.svg",
  "./help/assets/symbols/7-4.svg",
  "./help/assets/symbols/7-5.svg",
  "./help/assets/symbols/8-0.svg",
  "./help/assets/symbols/8-1.svg",
  "./help/assets/symbols/8-10.svg",
  "./help/assets/symbols/8-11.svg",
  "./help/assets/symbols/8-12.svg",
  "./help/assets/symbols/8-13.svg",
  "./help/assets/symbols/8-14.svg",
  "./help/assets/symbols/8-15.svg",
  "./help/assets/symbols/8-16.svg",
  "./help/assets/symbols/8-17.svg",
  "./help/assets/symbols/8-18.svg",
  "./help/assets/symbols/8-19.svg",
  "./help/assets/symbols/8-2.svg",
  "./help/assets/symbols/8-3.svg",
  "./help/assets/symbols/8-4.svg",
  "./help/assets/symbols/8-5.svg",
  "./help/assets/symbols/8-6.svg",
  "./help/assets/symbols/8-7.svg",
  "./help/assets/symbols/8-8.svg",
  "./help/assets/symbols/8-9.svg",
  "./help/available.js",
  "./help/index.html",
  "./icon-192.png",
  "./icon-512.png",
  "./index.html",
  "./LICENSE.md",
  "./manifest.webmanifest",
  "./privacy.html",
  "./register.js",
  "./THIRD_PARTY_NOTICES.md"
];
const SCOPE = new URL(self.registration.scope);
const START = new URL("./EIW_RelayWork_2.4.html", SCOPE).href;
const STATIC = new Set(FILES.map(file => new URL(file, SCOPE).href));

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(FILES.map(file => new Request(new URL(file, SCOPE), {cache: "reload"})))
  ));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== SCOPE.origin ||
      !url.pathname.startsWith(SCOPE.pathname)) return;
  url.search = "";
  const target = url.href === SCOPE.href ? START : url.href;
  if (!STATIC.has(target)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(target) || fetch(event.request);
  })());
});
