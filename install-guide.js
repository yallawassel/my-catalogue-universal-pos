/* Raffi — "Install this catalogue as an app" guide for the public catalogue (index.html).
   • Android / Chrome / Edge: one-tap install button (the browser's own install popup).
   • iPhone / iPad: Apple allows no popup, so we show the Share → Add to Home Screen steps.
   • In-app browsers (Instagram, Facebook, TikTok…): explain how to open in the real browser first.
   Opens from the "Install App" button, or by itself when the link has ?install=1 (from the admin QR).
   • A slim "Install" bar slides up by itself (Chrome / Edge / Samsung: one tap installs; iPhone: opens the steps).
     Hidden once installed, or for 7 days after ✕. Pages can turn it off with window.MCInstallNoBanner = true. */
(() => {
  if (window.MCInstall) return;
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|musical_ly|Snapchat|; wv\)/i.test(ua);
  const iosOther = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  const samsung = /SamsungBrowser/i.test(ua);
  const chromium = !isIOS && !inApp && /Chrome|Chromium|Edg\/|SamsungBrowser|OPR\//.test(ua) && !/Firefox|FxiOS/.test(ua);
  const startedAt = Date.now();
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

  let promptEvent = null, sheet = null, installed = false;
  const buttons = new Set();
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptEvent = e; if (sheet) render(); showBar(); });
  addEventListener('appinstalled', () => { installed = true; promptEvent = null; buttons.forEach(b => b.hidden = true); hideBar(); if (sheet) render(); });

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shop = () => { const b = window.MCShop && MCShop.biz; return { name: window.MCInstallName || (b && b.company_name) || document.title.replace(/ · .*$/, '') || 'Catalogue', icon: window.MCInstallIcon || (b && b.logo_url) || 'icon-192.png' }; };
  const cleanUrl = () => { const u = new URL(location.href); u.searchParams.delete('install'); return u.href; };

  const css = `
.mci-ov{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center;animation:mciF .2s}
@keyframes mciF{from{opacity:0}}@keyframes mciU{from{transform:translateY(40px);opacity:.4}}
.mci{background:#fff;color:#0f172a;width:100%;max-width:440px;border-radius:24px 24px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.25);animation:mciU .25s ease-out;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;max-height:92vh;overflow:auto}
@media(min-width:600px){.mci-ov{align-items:center}.mci{border-radius:24px}}
.mci-x{float:right;border:0;background:#f1f5f9;width:34px;height:34px;border-radius:50%;font-size:16px;cursor:pointer;color:#334155}
.mci-app{display:flex;align-items:center;gap:12px;margin:4px 0 14px}
.mci-app img{width:64px;height:64px;border-radius:16px;object-fit:contain;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.15)}
.mci-app b{display:block;font-size:19px}.mci-app small{color:#64748b;font-size:13px}
.mci-ar{direction:rtl;text-align:right;color:#64748b;font-size:13px;margin-top:2px}
.mci-big{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border:0;border-radius:16px;padding:16px;font-size:17px;font-weight:800;color:#fff;background:var(--brand,#0f766e);box-shadow:0 8px 22px rgba(0,0,0,.18);cursor:pointer}
.mci-steps{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.mci-steps li{display:flex;gap:12px;align-items:center;background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:11px 12px}
.mci-n{flex:none;width:28px;height:28px;border-radius:50%;background:var(--brand,#0f766e);color:#fff;font-weight:800;display:grid;place-items:center;font-size:14px}
.mci-steps .t{flex:1;font-size:15px;line-height:1.35}.mci-steps .t b{white-space:nowrap}
.mci-ic{flex:none;width:38px;height:38px;border-radius:10px;background:#fff;border:1px solid #e2e8f0;display:grid;place-items:center;font-size:20px;color:#0a84ff}
.mci-ic svg{width:22px;height:22px}
.mci-note{margin-top:12px;font-size:13px;color:#64748b;text-align:center}
.mci-ok{text-align:center;padding:10px 0;font-size:16px}.mci-ok div{font-size:46px}
.mci-copy{margin-top:10px;width:100%;border:1px solid #cbd5e1;background:#fff;border-radius:12px;padding:12px;font-weight:700;font-size:15px;cursor:pointer}
.mci-qr{width:170px;height:170px;margin:6px auto 0;display:block}
.mci-arrow{position:fixed;left:50%;bottom:calc(6px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10000;font-size:34px;animation:mciB 1s infinite;pointer-events:none}
@keyframes mciB{50%{transform:translate(-50%,8px)}}
.mci-bar{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:9998;max-width:460px;margin:0 auto;display:flex;align-items:center;gap:10px;background:#fff;color:#0f172a;border-radius:18px;padding:10px 10px 10px 12px;box-shadow:0 10px 34px rgba(0,0,0,.28);font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;animation:mciU .3s ease-out}
.mci-bar img{flex:none;width:44px;height:44px;border-radius:12px;object-fit:contain;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.12)}
.mci-bar .t{flex:1;min-width:0;line-height:1.25}.mci-bar .t b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mci-bar .t small{color:#64748b;font-size:12px}
.mci-bar .go{flex:none;border:0;border-radius:12px;padding:11px 16px;font-weight:800;font-size:15px;color:#fff;background:var(--brand,#0f766e);cursor:pointer}
.mci-bar .x{flex:none;border:0;background:transparent;color:#94a3b8;font-size:18px;width:28px;height:28px;cursor:pointer;padding:0}
body.mci-has-bar .cartbar{bottom:calc(84px + env(safe-area-inset-bottom))}
.mci-wait{display:flex;align-items:center;justify-content:center;gap:10px;padding:14px;border-radius:14px;background:#f1f5f9;font-weight:700;margin-bottom:12px}
.mci-spin{width:20px;height:20px;border:3px solid #cbd5e1;border-top-color:var(--brand,#0f766e);border-radius:50%;animation:mciS .8s linear infinite}@keyframes mciS{to{transform:rotate(360deg)}}
.mci-more{margin-top:4px}.mci-more summary{cursor:pointer;color:#475569;font-size:14px;text-align:center;margin:6px 0 10px}`;

  const shareSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
  const plusSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  const step = (n, icon, en, ar) => `<li><span class="mci-n">${n}</span><span class="t">${en}<div class="mci-ar">${ar}</div></span>${icon ? `<span class="mci-ic">${icon}</span>` : ''}</li>`;

  function body() {
    const s = shop();
    if (installed || standalone()) return `<div class="mci-ok"><div>✅</div><b>${esc(s.name)} is installed</b><div class="mci-ar" style="text-align:center;font-size:14px">التطبيق منزّل على تلفونك</div><p class="mci-note">Open it any time from your home screen or desktop.</p></div>`;
    if (inApp) return `<ol class="mci-steps">
      ${step(1, '⋯', 'Tap the <b>⋯</b> or <b>⋮</b> menu at the top of this screen', 'اضغط على القائمة <b>⋯</b> فوق')}
      ${step(2, '🌐', isIOS ? 'Choose <b>Open in Safari</b>' : 'Choose <b>Open in Chrome</b> / <b>Open in browser</b>', isIOS ? 'اختار <b>فتح في Safari</b>' : 'اختار <b>فتح في المتصفح</b>')}
      ${step(3, '📲', 'Then tap <b>Install App</b> again', 'وبعدها اضغط <b>Install App</b> مرة تانية')}</ol>
      <button class="mci-copy" data-mci-copy>📋 Copy link · نسخ الرابط</button>`;
    if (isIOS) return `<ol class="mci-steps">
      ${step(1, shareSvg, iosOther ? 'Tap the <b>Share</b> button in the address bar' : 'Tap the <b>Share</b> button <small>(on newer iPhones tap <b>⋯</b> first, then Share)</small>', 'اضغط زر <b>المشاركة</b>')}
      ${step(2, plusSvg, 'Scroll down and tap <b>Add to Home Screen</b>', 'انزل واضغط <b>إضافة إلى الشاشة الرئيسية</b>')}
      ${step(3, '✓', 'Keep <b>Open as Web App</b> on, then tap <b>Add</b>', 'اضغط <b>إضافة</b>')}</ol>
      <p class="mci-note">${iosOther ? 'Works best in Safari. · ' : ''}The app icon will appear on your home screen.</p>`;
    if (promptEvent) return `<button class="mci-big" data-mci-go>📲 Install ${esc(s.name)}</button>
      <div class="mci-ar" style="text-align:center;margin-top:8px">اضغط لتنزيل التطبيق على تلفونك</div>
      <p class="mci-note">${esc(window.MCInstallWhat || 'Free · no app store needed · opens straight to the catalogue')}</p>`;
    const menuSteps = isAndroid ? `<ol class="mci-steps">
      ${step(1, '⋮', samsung ? 'Tap the <b>≡</b> menu at the bottom' : 'Tap the <b>⋮</b> menu at the top right', samsung ? 'اضغط القائمة <b>≡</b> تحت' : 'اضغط القائمة <b>⋮</b> فوق')}
      ${step(2, '📲', samsung ? 'Choose <b>Add page to</b> → <b>Home screen</b>' : 'Choose <b>Install app</b> or <b>Add to Home screen</b>', 'اختار <b>تثبيت التطبيق</b> أو <b>إضافة للشاشة الرئيسية</b>')}
      ${step(3, '✓', 'Tap <b>Install</b> to confirm', 'اضغط <b>تثبيت</b>')}</ol>` : `<p class="mci-note" style="margin-top:0">Click the <b>install icon</b> (⊕ / 🖥️) at the right of the address bar, or the ⋮ / ⋯ menu → <b>Install</b> / <b>Apps → Install this site as an app</b>.</p>`;
    // Chrome / Edge give the one-tap install popup a few seconds after the page opens — wait for it first.
    if (chromium && Date.now() - startedAt < 12000) { setTimeout(render, 12500 - (Date.now() - startedAt)); return `<div class="mci-wait"><span class="mci-spin"></span><span>Getting the app ready…<div class="mci-ar" style="text-align:center">لحظة، عم نحضّر التطبيق</div></span></div>
      <p class="mci-note" style="margin-top:0">Tap anywhere on the page and wait a few seconds — the <b>Install</b> button appears here.</p>
      <details class="mci-more"><summary>Or install from the browser menu</summary>${menuSteps}</details>`; }
    if (isAndroid) return menuSteps;
    if (chromium) return menuSteps + `<p style="margin:12px 0 6px;text-align:center">Or scan with your phone camera to install it there:</p><div id="mciQr"></div>`;
    // Safari on Mac, Firefox…: install on the phone instead.
    return `<p style="margin:0 0 6px;text-align:center">Scan with your phone camera to install it there:</p>
      <div id="mciQr"></div><div class="mci-ar" style="text-align:center">امسح الرمز بكاميرا التلفون</div>
      <p class="mci-note">On this computer: use the install icon in the address bar, if shown.</p>`;
  }

  function render() {
    if (!sheet) return;
    const s = shop();
    sheet.querySelector('.mci-body').innerHTML = body();
    sheet.querySelector('.mci-app img').src = s.icon;
    sheet.querySelector('.mci-app b').textContent = s.name;
    const q = sheet.querySelector('#mciQr');
    if (q && window.MCQR) q.innerHTML = MCQR.svg(cleanUrl(), { level: 'M', quiet: 2 }).replace('<svg ', '<svg class="mci-qr" ');
    const arrow = document.querySelector('.mci-arrow');
    if (arrow) arrow.remove();
    if (isIOS && !iosOther && !inApp && !installed && !standalone()) { const a = document.createElement('div'); a.className = 'mci-arrow'; a.textContent = '⬇️'; document.body.appendChild(a); }
  }

  function close() { if (sheet) sheet.remove(); sheet = null; const a = document.querySelector('.mci-arrow'); if (a) a.remove(); }

  function open() {
    if (!document.getElementById('mciCss')) { const st = document.createElement('style'); st.id = 'mciCss'; st.textContent = css; document.head.appendChild(st); }
    close();
    sheet = document.createElement('div');
    sheet.className = 'mci-ov';
    sheet.innerHTML = `<div class="mci" role="dialog" aria-modal="true" aria-label="Install app"><button class="mci-x" aria-label="Close" data-mci-x>✕</button>
      <div class="mci-app"><img alt=""><div><b></b><small>${esc(window.MCInstallSub || 'Add this catalogue to your phone as an app')}</small><div class="mci-ar">${esc(window.MCInstallSubAr || 'نزّل الكتالوج كتطبيق على تلفونك')}</div></div></div>
      <div class="mci-body"></div></div>`;
    sheet.addEventListener('click', async e => {
      if (e.target === sheet || e.target.closest('[data-mci-x]')) return close();
      if (e.target.closest('[data-mci-go]') && promptEvent) {
        const ev = promptEvent; promptEvent = null;
        ev.prompt(); const r = await ev.userChoice.catch(() => null);
        if (r && r.outcome === 'accepted') installed = true;
        render();
      }
      if (e.target.closest('[data-mci-copy]')) {
        const b = e.target.closest('[data-mci-copy]');
        try { await navigator.clipboard.writeText(cleanUrl()); b.textContent = '✅ Copied — paste it in Chrome / Safari'; } catch { prompt('Copy this link:', cleanUrl()); }
      }
    });
    document.body.appendChild(sheet);
    render();
  }

  function bind(btn) {
    if (!btn || buttons.has(btn)) return;
    buttons.add(btn);
    if (standalone()) { btn.hidden = true; return; }
    btn.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); if (promptEvent) install(); else open(); }, true);
  }

  // One tap: the browser's own "Install app?" popup, straight away.
  async function install() {
    if (!promptEvent) return open();
    const ev = promptEvent; promptEvent = null;
    try { ev.prompt(); const r = await ev.userChoice; if (r && r.outcome === 'accepted') { installed = true; hideBar(); } } catch { open(); }
  }

  // Slim "Install" bar that slides up by itself.
  let bar = null;
  const barKey = () => { const q = new URLSearchParams(location.search); return 'mciBarOff:' + location.pathname.replace(/[^/]*$/, '') + (location.pathname.split('/').pop() || 'index.html') + ':' + (q.get('shop') || ''); };
  const barOff = () => { try { return Date.now() < +(localStorage.getItem(barKey()) || 0); } catch { return false; } };
  function hideBar() { if (bar) bar.remove(); bar = null; document.body && document.body.classList.remove('mci-has-bar'); }
  let barTries = 0;
  function showBar() {
    if (window.MCInstallNoBanner || bar || installed || standalone() || barOff() || !document.body) return;
    // Catalogue: wait until the shop's name and logo have loaded, so the bar shows the right app.
    if (new URLSearchParams(location.search).get('shop') && /index\.html$|\/$/.test(location.pathname) && !(window.MCShop && MCShop.biz) && ++barTries < 20) { setTimeout(showBar, 600); return; }
    if (!promptEvent && !(isIOS && !inApp)) return; // only when one tap works (Chrome/Edge) or on iPhone (steps)
    if (!document.getElementById('mciCss')) { const st = document.createElement('style'); st.id = 'mciCss'; st.textContent = css; document.head.appendChild(st); }
    const s = shop();
    bar = document.createElement('div'); bar.className = 'mci-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Install app');
    bar.innerHTML = `<img alt="" src="${esc(s.icon)}"><div class="t"><b>${esc(s.name)}</b><small>${esc(window.MCInstallBarText || 'Add the app to your home screen')} · <span dir="rtl">نزّل التطبيق</span></small></div><button class="go" type="button">📲 Install</button><button class="x" type="button" aria-label="Not now">✕</button>`;
    bar.querySelector('.go').onclick = () => { if (promptEvent) install(); else { hideBar(); open(); } };
    bar.querySelector('.x').onclick = () => { try { localStorage.setItem(barKey(), String(Date.now() + 7 * 864e5)); } catch {} hideBar(); };
    document.body.appendChild(bar); document.body.classList.add('mci-has-bar');
  }
  // iPhone has no install event: offer the steps a few seconds after the page opens.
  if (isIOS && !inApp) addEventListener('load', () => setTimeout(showBar, 4000));
  else addEventListener('load', () => setTimeout(showBar, 1500));

  window.MCInstall = { open, close, bind, install, showBar, hideBar, get canPrompt() { return !!promptEvent; } };

  // Auto-open from the admin's "Install my catalogue" link (?install=1), once the shop has loaded.
  if (new URLSearchParams(location.search).get('install') === '1' && !standalone()) {
    let tries = 0;
    const wait = () => { if ((window.MCShop && MCShop.biz) || ++tries > 40) { open(); history.replaceState(null, '', cleanUrl()); } else setTimeout(wait, 250); };
    addEventListener('load', () => setTimeout(wait, 300));
  }
})();
