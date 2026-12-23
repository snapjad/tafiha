// طفّيها — offline support. App files (fonts included): network first, cache as fallback.
const CACHE = 'tafiha-v63';
const SHELL = [
  './', './index.html', './css/fonts.css', './css/app.css', './css/onboarding.css', './manifest.webmanifest',
  './assets/fonts/alexandria-arabic.woff2', './assets/fonts/alexandria-latin-ext.woff2', './assets/fonts/alexandria-latin.woff2', './assets/fonts/big-shoulders-display-latin-ext.woff2', './assets/fonts/big-shoulders-display-latin.woff2', './assets/fonts/readex-pro-arabic.woff2', './assets/fonts/readex-pro-latin-ext.woff2', './assets/fonts/readex-pro-latin.woff2',
  './js/i18n.js', './js/account.js', './js/captcha.js', './js/content.js', './js/clinics.js', './js/guide.js', './js/clinic-notes.js', './js/sparks.js', './js/track.js', './js/install.js', './js/unsubscribe.js', './js/onboarding.js', './js/notify.js', './js/sb.js', './js/validate.js', './js/security.js', './js/vendor/supabase.js', './js/vendor/html2canvas.js', './js/vendor/jspdf.js', './js/vendor/mp4-muxer.js',
  './js/app.js', './js/store.js', './js/craving.js', './js/share.js', './js/home-stairs.js', './js/stations.js', './js/stairs.js', './js/smoky.js', './js/mentor.js', './js/mentor-interview.js', './js/voice.js', './js/assessment.js', './js/plan.js', './js/report.js', './js/merge.js', './js/sync.js', './js/config.js',
  './assets/icons/coins.webp', './assets/icons/pack.webp', './assets/icons/drop.webp', './assets/icons/heart.webp', './assets/icons/shield.webp', './assets/icons/gum.webp', './assets/icons/patch.webp', './assets/icons/target.webp', './assets/icons/cig.webp', './assets/icons/vape.webp', './assets/icons/hookah.webp',
  './assets/brand/tafiha-logo-transparent-dark.svg', './assets/brand/tafiha-logo-transparent-light.svg', './assets/brand/tafiha-icon-rounded.svg', './assets/brand/tafiha-mark-transparent-light.svg', './assets/brand/favicon.svg', './assets/mentor/mentor-layers.svg',
  './assets/icon-192.png', './assets/icon-512.png', './assets/icon-maskable-512.png', './assets/apple-touch-icon.png', './assets/favicon-32.png',
];

// The scene on the home page: models and pictures are kept the first time they are seen, and served from here
// after that. They never change under the same name; a new set gets a new number.
const STAIRS = 'tafiha-stairs-1';
const stairs = async (req) => {
  const cache = await caches.open(STAIRS), hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.status === 200) await cache.put(req, res.clone());
  return res;
};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => /^tafiha-v\d+$/.test(k) && k !== CACHE || /^tafiha-stairs-/.test(k) && k !== STAIRS).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (!url.search && url.href.startsWith(new URL('./assets/stairs/', self.registration.scope).href)) { e.respondWith(stairs(req)); return; }
  const allowed = new Set(SHELL.map((path) => new URL(path, self.registration.scope).href));
  // OAuth codes, unknown paths and query strings never enter the cache.
  if (url.search || !allowed.has(url.href)) return;
  // always revalidate app files so an update shows up on the next open
  e.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)));
    }
    return res;
  }).catch(async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    if (req.mode === 'navigate') return (await caches.match('./index.html')) || Response.error();
    return Response.error();
  }));
});
