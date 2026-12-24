/* يحفظ نسخة من السجل على الجهاز ليفتح دون إنترنت.
   مع الإنترنت يجلب أحدث نسخة أولًا، فيصل التحديث تلقائيًا. لا يلمس بيانات الطلاب. */
const PRE = 'sijil|' + self.registration.scope + '|';
const CACHE = PRE + 'v1';
const FILES = ['./', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), base = new URL(self.registration.scope);
  if (r.method !== 'GET' || u.origin !== base.origin) return;
  const page = u.pathname === base.pathname || u.pathname === base.pathname + 'index.html';
  const key = page ? './' : './' + u.pathname.slice(base.pathname.length);
  if (!page && !FILES.includes(key)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), old = await c.match(key);
    const net = fetch(page ? new Request(u.href, { cache: 'no-cache' }) : r).then(async x => { if (x.ok && !x.redirected) await c.put(key, x.clone()); return x; });
    if (!old) return net;
    e.waitUntil(net.catch(() => {}));
    // شبكة بطيئة أو مقطوعة: افتح النسخة المحفوظة
    return Promise.race([net.then(x => x.ok ? x : old, () => old), new Promise(ok => setTimeout(() => ok(old), 3500))]);
  })());
});
