/* ผู้ช่วยตัวจิ๋ว (service worker) — เปลี่ยน VERSION ทุกครั้งที่แก้ไฟล์หน้าเว็บ */
const VERSION = 'viriya-4.14.0';
const SHELL = 'shell-' + VERSION, MEDIA = 'media-v2';
const PRECACHE = ['./', './index.html', './app.css', './v3.css', './v4.css', './ripple.js', './docx.js', './samples.js', './book-edit.js', './book-live.js', './app.js', './tour.js', './data.js', './detail.js', './model.js', './guide.js', './guide-shots.js', './tasks.js', './help.js', './plans.js', './config.js', './manifest.webmanifest', './book.html', './book.css', './book-font.js',
  './assets/icons/icon-192.png', './assets/img/logo-256.png', './assets/img/hero-monk.webp', './assets/goals/G1.webp', './assets/goals/G2.webp', './assets/goals/G3.webp', './assets/goals/G4.webp', './assets/goals/G1-icon.webp', './assets/goals/G2-icon.webp', './assets/goals/G3-icon.webp', './assets/goals/G4-icon.webp', './assets/goals/ALL-icon.webp', './assets/goals/G1-emblem.webp', './assets/goals/G2-emblem.webp', './assets/goals/G3-emblem.webp', './assets/goals/G4-emblem.webp', './assets/goals/ALL-emblem.webp', './assets/img/logo.webp', './assets/img/wheel.webp', './assets/icons/apple-touch-icon.png', './assets/img/profile.jpg', './assets/img/profile-full.jpg',
  './assets/img/school.png', './assets/img/cover-2569-s.webp', './assets/img/cover-2570-s.webp', './assets/img/cover-2571-s.webp', './assets/img/garuda.png', './assets/img/sbu-seal.png', './assets/img/sbu-logo.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(PRECACHE)).catch(() => {})));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if ((k.startsWith('shell-') && k !== SHELL) || (k.startsWith('media-') && k !== MEDIA)) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
const timeout = ms => new Promise((_, r) => setTimeout(() => r(new Error('timeout')), ms));
/* เน็ตช้าหรือหลุด: ใช้ไฟล์ที่เก็บไว้ (ไม่สน ?v=) · index.html ใช้แทนได้เฉพาะตอนเปิดหน้า ห้ามใช้แทนไฟล์ .js/.css */
async function networkFirst(req, key) {
  const c = await caches.open(SHELL), saved = () => c.match(key || req, { ignoreSearch: true });
  const net = fetch(req).then(res => { if (res && res.ok) c.put(key || req, res.clone()); return res; });
  try { return await Promise.race([net, timeout(6000)]); }
  catch (e) { return (await saved()) || (req.mode === 'navigate' && await c.match('./index.html')) || net.catch(() => Response.error()); }
}
async function cacheFirst(req) {
  const c = await caches.open(MEDIA); const hit = await c.match(req); if (hit) return hit;
  try { const res = await fetch(req); if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }
  catch (e) { return (await caches.match(req)) || Response.error(); }
}
async function swr(req) {
  const c = await caches.open(MEDIA); const hit = await c.match(req);
  const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (/script\.google(usercontent)?\.com$/.test(url.hostname)) return;          // ข้อมูลจาก Apps Script: ส่งตรง ไม่เก็บ
  if (/(^|\.)google\.com$/.test(url.hostname) && url.pathname.startsWith('/thumbnail')) return e.respondWith(cacheFirst(req));
  if (req.mode === 'navigate') return e.respondWith(networkFirst(req, /\/book\.html$/.test(url.pathname) ? './book.html' : './index.html'));
  if (url.origin === location.origin) {
    if (/\.(webp|png|jpe?g|svg|gif|ico)$/i.test(url.pathname)) return e.respondWith(cacheFirst(req));
    if (/\.(js|css|webmanifest)$/i.test(url.pathname)) return e.respondWith(networkFirst(req));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return e.respondWith(swr(req));
});
