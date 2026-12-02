/* Raffi admin — "📲 Install your catalogue as an app" card (Settings page).
   Shows a QR code + buttons that open the shop's public catalogue with ?install=1,
   where install-guide.js walks the phone through installing it (Android or iPhone). */
(() => {
  const $ = id => document.getElementById(id);
  const A = () => window.MCAdmin;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const link = () => {
    const b = A() && A().biz; if (!b || !b.slug) return '';
    const base = /(^|\.)myraffi\.com$/.test(location.hostname) ? 'https://myraffi.com/index.html?shop=' + encodeURIComponent(b.slug)
      : (A().businessUrl ? A().businessUrl() : new URL('index.html?shop=' + encodeURIComponent(b.slug), location.href).href);
    return base + (base.includes('?') ? '&' : '?') + 'install=1';
  };

  const css = `
.mcic{margin-top:16px;border-radius:18px;padding:16px;background:var(--grad-soft,linear-gradient(135deg,#e3f7f3,#fff7e0,#fff3ea));border:1.5px solid #99f6e4}
.mcic-top{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.mcic-qr{flex:none;width:132px;height:132px;background:#fff;border-radius:14px;padding:6px;box-shadow:0 4px 14px rgba(0,0,0,.08)}
.mcic-qr svg{width:100%;height:100%;display:block}
.mcic-txt{flex:1;min-width:190px}
.mcic-txt h3{margin:0 0 4px;font-size:18px}
.mcic-txt p{margin:0;color:var(--muted,#627a76);font-size:14px;line-height:1.45}
.mcic-os{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.mcic-os span{background:#fff;border:1px solid var(--line,#dde9e6);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700}
.mcic-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.mcic-btns .btn{flex:1;min-width:140px;justify-content:center}`;

  function render(box) {
    const b = A().biz, url = link();
    box.innerHTML = `
      <div class="mcic-top">
        <div class="mcic-qr">${window.MCQR ? MCQR.svg(url, { level: 'M', quiet: 1 }) : ''}</div>
        <div class="mcic-txt">
          <h3>🛍️ Your catalogue app — installed from the catalogue</h3>
          <p>This is a separate app from Raffi Admin. Open your catalogue (scan, or tap <b>Open my catalogue</b>) and press <b>Install</b> there — ${esc(b.company_name || 'your shop')} gets its own icon and opens straight to your products. Customers install it the same way.</p>
          <div class="mcic-os"><span>🤖 Android: one tap</span><span>🍎 iPhone: Share → Add to Home Screen</span></div>
        </div>
      </div>
      <div class="mcic-btns">
        <a class="btn primary" href="${esc(url)}" target="_blank" rel="noopener">🛍️ Open my catalogue</a>
        <button class="btn" type="button" data-mcic="copy">🔗 Copy install link</button>
        ${navigator.share ? '<button class="btn" type="button" data-mcic="share">📤 Send to customers</button>' : ''}
      </div>
      <p class="hint" style="margin:10px 0 0">Your customers can install it too: the <b>Install App</b> button is at the top of your catalogue.</p>`;
    box.dataset.url = url;
  }

  function mount() {
    const anchor = $('installBusinessAdmin');
    if (!anchor || !A() || !A().biz || !A().biz.slug) return;
    let box = $('mcInstallCard');
    if (!box) {
      if (!$('mcicCss')) { const st = document.createElement('style'); st.id = 'mcicCss'; st.textContent = css; document.head.appendChild(st); }
      box = document.createElement('div'); box.id = 'mcInstallCard'; box.className = 'mcic';
      (anchor.closest('.row') || anchor).insertAdjacentElement('afterend', box);
      box.addEventListener('click', async e => {
        const t = e.target.closest('[data-mcic]'); if (!t) return;
        const url = box.dataset.url, name = (A().biz && A().biz.company_name) || 'our catalogue';
        if (t.dataset.mcic === 'copy') {
          try { await navigator.clipboard.writeText(url); t.textContent = '✅ Copied'; setTimeout(() => t.textContent = '🔗 Copy install link', 2000); }
          catch { prompt('Copy this link:', url); }
        } else if (t.dataset.mcic === 'share') {
          navigator.share({ title: name, text: `📲 ${name} — install our catalogue as an app · نزّل الكتالوج كتطبيق`, url }).catch(() => {});
        }
      });
    }
    if (box.dataset.url !== link()) render(box);
  }

  // The business loads after sign-in; keep the card in step with it.
  setInterval(mount, 1500);
  addEventListener('load', mount);
})();
