const CACHE_NAME = 'my-catalogue-pro-v120';
const PHOTO_CACHE = 'raffi-photos'; // item photos, kept across app updates so the POS shows them offline
const APP_SHELL = ['./', './admin.html', './index.html', './orders.html', './clients.html', './clients.js', './quotation.html', './driver-tracking.html', './delivery.html', './platform-admin.html', './saas.js', './theme.css', './storefront.css', './admin-pro.js', './photo-studio.js', './photo-match.js', './excel-columns.js', './ai-pro.js', './templates.js', './layouts.js', './banner.js', './banner-admin.js', './sales.js', './sale-admin.js', './stock.js', './stock-admin.js', './pieces-admin.js', './quote.js', './shop-plus.js', './preorder.js', './shop-admin.js', './shop-admin.css', './import-undo.js', './catalogue-transfer.js', './scan.js', './ai-cutout.js', './restaurant.js', './pos.html', './pos.css', './pos.webmanifest', './pos-core.js', './pos-print.js', './pos-sell.js', './pos-office.js', './pos-reports.js', './pos-stock.js', './templates.css', './design-studio.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './raffi-mark.svg', './alerts.js', './qr.js', './share.js', './scan-fields.js', './dup-guard.js', './quote-send.js', './brand-fonts.js', './category-picker.js', './install-guide.js', './install-card.js', './product-photos.js', './plan-gate.js', './business-types.js', './tryon-admin.js', './variants-admin.js', './apple-touch-icon.png', './apple-touch-icon-hq.png', './welcome.html', './platform-admin.html', './platform.webmanifest', './icon-hq-192.png', './icon-hq-512.png'];
// Precache the full app shell only for business pages (admin, POS, orders…). Shoppers who install a
// shop's catalogue get a light worker: pages are cached as they browse, nothing heavy is downloaded up front.
const precache = () => caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL).then(() => cache.put('./__mc_precached', new Response('1'))).catch(()=>{}));
const BIZ_PAGE = /\/(admin|pos|orders|clients|platform-admin|quotation|driver-tracking|delivery)\.html/i;
self.addEventListener('install', event => { event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => list.some(c => BIZ_PAGE.test(new URL(c.url).pathname)) ? precache() : null).catch(()=>{})); self.skipWaiting(); });
self.addEventListener('message', event => { if (event.data === 'mc-precache') event.waitUntil(caches.open(CACHE_NAME).then(c => c.match('./__mc_precached')).then(hit => hit ? null : precache())); });
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME && k !== PHOTO_CACHE).map(k => caches.delete(k)))).then(()=>self.clients.claim())); });
let slowUntil = 0; // after one slow answer, the next files come from the device at once (for 30 s)
const CDN_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('fetch', event => { const req=event.request; if(req.method==='GET' && CDN_HOSTS.includes(new URL(req.url).hostname)){ event.respondWith(caches.open(CACHE_NAME).then(c=>c.match(req).then(hit=>{ const net=fetch(req).then(res=>{ if(res.ok||res.type==='opaque') c.put(req,res.clone()); return res; }).catch(()=>hit); return hit||net; }))); return; }
  // item photos (Supabase Storage): from the device first, refreshed in the background — the till shows them offline
  if(req.method==='GET' && /\.supabase\.co$/.test(new URL(req.url).hostname) && new URL(req.url).pathname.includes('/storage/v1/')){ event.respondWith(caches.open(PHOTO_CACHE).then(c=>c.match(req,{ignoreVary:true}).then(hit=>{ const net=fetch(req).then(res=>{ if(res.ok||res.type==='opaque') c.put(req,res.clone()); return res; }).catch(()=>hit||Response.error()); if(hit){ event.waitUntil(net.catch(()=>{})); return hit; } return net; }))); return; }
  if(req.method!=='GET' || new URL(req.url).origin!==self.location.origin) return;
  // network first, but never wait more than 4 s when this page is already on the device:
  // Wi-Fi connected with no internet behind it must not leave the POS on a blank screen
  const fromCache=()=>caches.match(req).then(c=>c||caches.match(req,{ignoreSearch:true}));
  const fallback=()=>fromCache().then(cached=>cached||(req.mode==='navigate'?caches.match(/\/pos\.html/.test(req.url)?'./pos.html':'./index.html'):Promise.reject(new Error('Offline resource unavailable'))));
  event.respondWith(new Promise((resolve,reject)=>{ let done=false; const finish=r=>{ if(!done){ done=true; resolve(r); } };
    const t=setTimeout(()=>{ slowUntil=Date.now()+30000; fromCache().then(c=>{ if(c) finish(c); }); }, Date.now()<slowUntil?0:4000);
    fetch(req).then(res=>{ clearTimeout(t); if(!done) slowUntil=0; if(res.ok && res.status===200 && !/\.(mp4|webm)(\?|$)/.test(req.url) && !req.url.includes('/rest/v1/') && !req.url.includes('/auth/v1/')){const copy=res.clone();caches.open(CACHE_NAME).then(c=>c.put(req,copy));} finish(res); })
      .catch(()=>{ clearTimeout(t); if(done) return; fallback().then(finish,e=>{ if(!done){ done=true; reject(e); } }); });
  })); });

// Raffi order alerts (Web Push)
self.addEventListener('push', event => {
  let d = {}; try { d = event.data ? event.data.json() : {}; } catch (_) { d = { title: 'Raffi', body: event.data ? event.data.text() : '' }; }
  const title = d.title || '🛎️ New order', url = new URL(d.url || './orders.html', self.registration.scope).href;
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, { body: d.body || '', tag: d.tag || 'raffi-order', renotify: true, requireInteraction: true, icon: './icon-192.png', badge: './icon-192.png', vibrate: [300, 120, 300, 120, 600], data: { url } }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => list.forEach(c => c.postMessage({ type: 'mc-new-order', title, body: d.body || '' })))
  ]));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || new URL('./orders.html', self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const hit = list.find(c => c.url.split('#')[0] === url.split('#')[0]);
    if (hit) return hit.focus();
    return self.clients.openWindow(url);
  }));
});
