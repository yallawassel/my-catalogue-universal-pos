/* Raffi admin — "Choose your plan" gate.
   A new shop (plan "pending"), or a shop whose trial/subscription ended, can't use the admin
   until the owner chooses: the free trial (once) or a monthly / yearly plan.
   Every choice rings the platform owner's phone (subscription request + push). */
(() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let shownFor = null, busy = false;

  const css = `
.pg-ov{position:fixed;inset:0;z-index:9000;background:linear-gradient(160deg,#0f3b34,#123f38 45%,#2b1d14);overflow:auto;display:flex;align-items:flex-start;justify-content:center;padding:28px 14px 40px}
.pg{width:100%;max-width:760px;color:#fff;font-family:inherit}
.pg h1{margin:6px 0 6px;font-size:28px;line-height:1.2}.pg>p{margin:0 0 18px;opacity:.85;line-height:1.5}
.pg-ar{direction:rtl;text-align:right;opacity:.8;font-size:14px;margin:-12px 0 18px}
.pg-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
.pg-card{background:#fff;color:#16302c;border-radius:20px;padding:18px;box-shadow:0 14px 40px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:10px}
.pg-card.hl{outline:3px solid #f59e0b}
.pg-card h2{margin:0;font-size:20px}.pg-card .pr{font-size:15px;color:#627a76}
.pg-card ul{margin:0;padding-left:18px;color:#3c5551;font-size:14px;line-height:1.6}
.pg-card .btn{width:100%;justify-content:center;padding:14px;font-size:16px;font-weight:800;border-radius:14px}
.pg-card label{font-size:13px;font-weight:700;margin-top:2px}
.pg-card input,.pg-card select{width:100%}
.pg-seg{display:flex;gap:8px}.pg-seg button{flex:1;padding:10px;border-radius:12px;border:2px solid #dde9e6;background:#fff;font-weight:800;cursor:pointer;font:inherit}
.pg-seg button.on{border-color:#0f766e;background:#e3f7f3;color:#0f766e}
.pg-msg{min-height:20px;font-size:14px;font-weight:700}
.pg-ok{background:#ecfdf5;color:#065f46;border-radius:14px;padding:14px;font-weight:700;line-height:1.5}
.pg-foot{margin-top:18px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;opacity:.85;font-size:14px}
.pg-foot button{background:none;border:1px solid rgba(255,255,255,.4);color:#fff;border-radius:10px;padding:8px 12px;cursor:pointer;font:inherit}
.pg-ways a{color:#fff;margin-right:12px}`;

  const locked = s => s && (s.plan === 'pending' || s.paused || (s.days_left != null && s.days_left < 0));

  function ways(s) {
    const a = [];
    if (s.contact) a.push(`<a href="https://wa.me/${esc(String(s.contact).replace(/\D/g, ''))}" target="_blank" rel="noopener">💬 WhatsApp</a>`);
    if (s.phone) a.push(`<a href="tel:${esc(s.phone)}">📞 ${esc(s.phone)}</a>`);
    if (s.email) a.push(`<a href="mailto:${esc(s.email)}">✉️ Email</a>`);
    return a.join('');
  }

  function render(b, s, note) {
    if (!document.getElementById('pgCss')) { const st = document.createElement('style'); st.id = 'pgCss'; st.textContent = css; document.head.appendChild(st); }
    let ov = document.getElementById('pgOv');
    if (!ov) { ov = document.createElement('div'); ov.id = 'pgOv'; ov.className = 'pg-ov'; document.body.appendChild(ov); }
    document.documentElement.style.overflow = 'hidden';
    const canTrial = !s.trial_used && s.plan === 'pending';
    const days = Number(s.trial_days) || 14;
    const title = canTrial ? `Welcome to Raffi, ${esc(b.company_name || '')}! 🎉` : '⏸ Your plan has ended';
    const sub = canTrial ? `Choose your plan. Your first ${days} days are free — no payment now.`
      : 'Your products, orders and data are safe. Choose a plan and we will switch everything back on as soon as payment is received.';
    const subAr = canTrial ? `اختار اشتراكك، وأول ${days} يوم ببلاش.` : 'كل منتجاتك وطلبياتك محفوظة. اختار اشتراكك ومنرجّع نفتحلك بس يوصل الدفع.';
    const cur = s.plan === 'yearly' ? 'yearly' : 'monthly';
    ov.innerHTML = `<div class="pg">
      <h1>${title}</h1><p>${sub}</p><div class="pg-ar">${subAr}</div>
      ${note ? `<div class="pg-ok" style="margin-bottom:14px">${note}</div>` : ''}
      <div class="pg-cards"><div class="pg-card hl">
        <h2>${canTrial ? `🎁 ${days} days free, then your plan` : '💳 Choose your plan'}</h2>
        <div class="pg-seg"><button type="button" class="${cur === 'monthly' ? 'on' : ''}" data-plan="monthly">Monthly</button><button type="button" class="${cur === 'yearly' ? 'on' : ''}" data-plan="yearly">Yearly · save</button></div>
        <ul>${canTrial ? `<li>Everything switched on now: catalogue, orders, POS, alerts</li><li>No payment during the ${days} free days</li><li>Pay by Whish, OMT or cash before day ${days} to keep going</li><li>Not paid? The shop pauses by itself — nothing is deleted</li>`
          : '<li>Pay by Whish, OMT or cash — we contact you to confirm</li><li>Everything comes back exactly as it was</li>'}</ul>
        <label for="pgPhone">Your phone</label><input id="pgPhone" inputmode="tel" value="${esc(b.whatsapp ? '+' + String(b.whatsapp).replace(/\D/g, '') : '')}" placeholder="+961 70 000 000">
        <label for="pgWay">Best way to reach you</label><select id="pgWay"><option value="whatsapp">WhatsApp</option><option value="call">Phone call</option><option value="telegram">Telegram</option><option value="viber">Viber</option><option value="sms">SMS</option><option value="email">Email</option></select>
        <button class="btn primary" type="button" data-pg="plan">${canTrial ? `Start my ${days}-day free trial` : (s.pending_request ? 'Send again' : 'Send my request')}</button>
        <div class="pg-msg" id="pgPlanMsg">${!canTrial && s.pending_request ? '✓ Request already sent — we will contact you soon.' : ''}</div>
      </div></div>
      <div class="pg-foot"><span class="pg-ways">${s.contact || s.phone || s.email ? 'Questions? ' + ways(s) : ''}</span><button type="button" data-pg="out">Sign out</button></div>
    </div>`;
    ov.onclick = e => {
      const seg = e.target.closest('[data-plan]');
      if (seg) { ov.querySelectorAll('[data-plan]').forEach(x => x.classList.toggle('on', x === seg)); return; }
      const t = e.target.closest('[data-pg]'); if (!t || busy) return;
      if (t.dataset.pg === 'out') { const so = document.getElementById('signOut') || document.getElementById('mcSignOut'); if (so) so.click(); else MC.sb.auth.signOut().then(() => location.reload()); return; }
      if (t.dataset.pg === 'plan') {
        const plan = (ov.querySelector('[data-plan].on') || {}).dataset?.plan || 'monthly';
        return go(t, 'pgPlanMsg', () => MC.sb.rpc('mc_saas_start_plan', { p_business_id: b.id, p_plan: plan, p_phone: document.getElementById('pgPhone').value, p_way: document.getElementById('pgWay').value, p_message: '' }),
          r => r && r.opened ? done(`🎉 Your ${r.days}-day free trial has started (${plan} plan). Enjoy!`)
            : render(b, Object.assign({}, s, { plan, pending_request: true }), `✅ Request sent. We will contact you shortly to renew your ${plan} plan.`));
      }
    };
  }

  async function go(btn, msgId, call, ok) {
    busy = true; btn.disabled = true; const m = document.getElementById(msgId); if (m) { m.style.color = ''; m.textContent = 'Please wait…'; }
    try { const r = await call(); if (r.error) throw r.error; ok(r.data); }
    catch (e) { if (m) { m.style.color = '#b3261e'; m.textContent = '⚠️ ' + (e.message || e); } btn.disabled = false; }
    finally { busy = false; }
  }

  function done(text) {
    const ov = document.getElementById('pgOv');
    if (ov) ov.innerHTML = `<div class="pg"><div class="pg-ok" style="font-size:18px">${esc(text)}<br><small>Opening your admin…</small></div></div>`;
    setTimeout(() => location.reload(), 1600);
  }

  let okFor = null, okAt = 0, isHQ = null;
  async function check() {
    const b = window.MCAdmin && MCAdmin.biz;
    if (!b || !b.id || !window.MC || !MC.sb) return;
    if (shownFor === b.id && document.getElementById('pgOv')) return;
    if (okFor === b.id && Date.now() - okAt < 10 * 60 * 1000) return;   // re-check every 10 min once open
    if (isHQ === null) { try { const h = await MC.sb.rpc('mc_saas_is_platform_admin'); isHQ = h.data === true; } catch (_) { isHQ = false; } }
    if (isHQ) { okFor = b.id; okAt = Date.now(); return; }              // platform owner is never blocked
    const r = await MC.sb.rpc('mc_saas_my_subscription', { p_business_id: b.id });
    const s = r.data;
    if (!locked(s)) { shownFor = null; okFor = b.id; okAt = Date.now(); const ov = document.getElementById('pgOv'); if (ov) { ov.remove(); document.documentElement.style.overflow = ''; } return; }
    shownFor = b.id; render(b, s);
  }

  setInterval(() => { check().catch(() => {}); }, 2000);
  addEventListener('load', () => check().catch(() => {}));
})();
