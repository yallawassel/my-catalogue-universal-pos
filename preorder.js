/* Raffi — pre-orders on the catalogue (V40).
   When the shop turns on pre-orders (Delivery & payments → Pre-orders & deposit), the checkout asks for the
   date (and time / occasion), shows the deposit (عربون) and how to pay it, and adds all of it to the order
   and the WhatsApp message. The server checks the date and works out the deposit again (sql/V40_PREORDERS.sql). */
(function () {
  const AR = {
    'When do you need it?': 'إيمتى بدّك الطلبية؟', 'Date': 'التاريخ', 'Time (optional)': 'الساعة (اختياري)', 'Occasion (optional)': 'المناسبة (اختياري)',
    'Choose…': 'اختر…', 'Wedding': 'عرس', 'Engagement': 'خطوبة', 'Baptism / communion': 'عمادة / مناولة', 'Birthday': 'عيد ميلاد', 'Graduation': 'تخرّج',
    'New baby': 'استقبال مولود', 'Company event': 'مناسبة شركة', 'Holiday / feast': 'عيد', 'Other': 'غير',
    'Please choose the date you need your order.': 'يرجى اختيار تاريخ الطلبية.', 'Deposit to confirm': 'العربون لتأكيد الطلب',
    'Remaining on delivery': 'الباقي عند الاستلام', 'Pay the deposit by': 'ادفع العربون عبر', 'This date is fully booked. Please choose another date.': 'هالتاريخ مليان. يرجى اختيار تاريخ تاني.',
    'We are closed on this day. Please choose another date.': 'نحنا مسكّرين بهاليوم. يرجى اختيار تاريخ تاني.', 'Pre-order': 'طلب مسبق',
    'Deposit': 'العربون', 'paid': 'مدفوع', 'not paid yet': 'لم يُدفع بعد', 'Needed on': 'مطلوب بتاريخ', 'Occasion': 'المناسبة', 'Time': 'الساعة',
    'Your order is confirmed once the deposit is paid.': 'بتتأكّد الطلبية بعد دفع العربون.'
  };
  const OCCASIONS = ['Wedding', 'Engagement', 'Baptism / communion', 'Birthday', 'Graduation', 'New baby', 'Company event', 'Holiday / feast', 'Other'];
  const $ = id => document.getElementById(id);
  const S = () => window.MCShop;
  const lang = () => (window.MCShopPlus && MCShopPlus.lang) || 'en';
  const t = s => (lang() === 'ar' && AR[s]) || s;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let full = [], fullFor = '';

  const cfg = () => { const b = S() && S().biz, s = b && b.preorder_settings; return s && typeof s === 'object' && s.enabled ? s : null; };
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const nice = s => { const [y, m, d] = String(s || '').split('-'); return d ? d + '/' + m + '/' + y : ''; };
  function today() { // Lebanon date, as the server uses
    try { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); return new Date(p + 'T12:00:00'); } catch (_) { return new Date(); }
  }
  function leadDays() {
    const s = cfg(); if (!s) return 0;
    const prods = (S().products || []), byId = Object.fromEntries(prods.map(p => [p.id, p]));
    return Math.max(Number(s.lead_days) || 0, ...(S().cart || []).map(x => Number((byId[x.id] || {}).lead_days) || 0));
  }
  function earliest() { const d = today(); d.setDate(d.getDate() + leadDays()); return iso(d); }
  function deposit(total) {
    const s = cfg(); if (!s || !s.deposit_on) return 0;
    const v = Math.max(0, Number(s.deposit_value) || 0);
    if (s.deposit_kind === 'amount') return total > 0 ? Math.min(v, total) : v;
    return Math.round(total * Math.min(v, 100)) / 100;
  }
  function dateProblem(v) {
    const s = cfg(); if (!s) return '';
    if (!v) return t('Please choose the date you need your order.');
    if (v < earliest()) return (lang() === 'ar' ? 'أقرب تاريخ لهالطلبية: ' : 'The earliest date for this order is ') + nice(earliest()) + '.';
    if ((s.closed || []).includes(v)) return t('We are closed on this day. Please choose another date.');
    if (full.includes(v)) return t('This date is fully booked. Please choose another date.');
    return '';
  }
  async function loadFull() {
    const b = S().biz; if (!cfg() || !cfg().max_per_day || fullFor === b.id) return; fullFor = b.id;
    try { const r = await MC.sb.rpc('mc_saas_full_dates', { p_business_id: b.id }); full = Array.isArray(r.data) ? r.data : []; } catch (_) { full = []; }
  }

  /* checkout block, put in by shop-plus.js buildCheckout() */
  function mount(box) {
    const s = cfg(); if (!s || !box || $('poBox')) return;
    loadFull();
    const d = document.createElement('div'); d.id = 'poBox'; d.className = 'po-box';
    d.innerHTML = `<b class="po-title">📅 ${t('When do you need it?')}</b>
      <div class="po-row"><label>${t('Date')}<input type="date" id="poDate" min="${earliest()}"></label>
      <label>${t('Time (optional)')}<input type="time" id="poTime"></label></div>
      ${s.ask_occasion !== false ? `<label>${t('Occasion (optional)')}<select id="poOcc"><option value="">${t('Choose…')}</option>${OCCASIONS.map(o => `<option value="${esc(o)}">${esc(t(o))}</option>`).join('')}</select></label>` : ''}
      <div id="poMsg" class="desc"></div>${s.note ? `<div class="desc po-note">ℹ️ ${esc(s.note)}</div>` : ''}`;
    box.prepend(d);
    $('poDate').addEventListener('change', () => { $('poMsg').textContent = dateProblem($('poDate').value); });
    if (!document.getElementById('poCss')) {
      const css = document.createElement('style'); css.id = 'poCss';
      css.textContent = `.po-box{border:1.5px solid var(--brand,#7c3aed);border-radius:14px;padding:12px;margin:0 0 12px;background:color-mix(in srgb,var(--brand,#7c3aed) 6%,transparent)}
.po-title{display:block;margin-bottom:6px}.po-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}.po-box label{display:block}.po-box input,.po-box select{width:100%}
#poMsg{color:#b91c1c;font-weight:600}#poMsg:empty{display:none}.po-dep b{color:var(--brand,#7c3aed)}.po-track{border:1px solid #e5e7eb;border-radius:12px;padding:10px;margin:10px 0;line-height:1.7}`;
      document.head.appendChild(css);
    }
  }
  /* min date follows the cart (some products need more days) */
  function refresh() { const el = $('poDate'); if (!el) return; el.min = earliest(); if (el.value) $('poMsg').textContent = dateProblem(el.value); }
  function summaryRows(total) {
    const dep = deposit(total), f = S().fmt; if (!cfg() || !dep) return '';
    return `<div class="po-dep"><span>${t('Deposit to confirm')}</span><b>${f(dep)}</b></div><div><span>${t('Remaining on delivery')}</span><b>${f(Math.max(0, total - dep))}</b></div>`;
  }
  /* sync: called when the customer presses Send */
  function extras(total) {
    if (!cfg()) return { payload: {} };
    const v = $('poDate') ? $('poDate').value : '', err = dateProblem(v);
    if (err) { if ($('poDate')) { $('poMsg').textContent = err; $('poDate').focus(); } return { error: err }; }
    const occ = $('poOcc') ? $('poOcc').value : '';
    return { payload: { delivery_date: v, delivery_time: ($('poTime') && $('poTime').value) || null, occasion: occ || null }, date: v, time: ($('poTime') || {}).value || '', occ, dep: deposit(total) };
  }
  function waLines(x, pay) {
    if (!x || !x.date) return [];
    const ar = lang() === 'ar', f = S().fmt, out = ['', '📅 ' + (ar ? 'طلب مسبق — مطلوب بتاريخ: ' : 'PRE-ORDER — needed on: ') + nice(x.date) + (x.time ? ' · ' + x.time : '')];
    if (x.occ) out.push((ar ? 'المناسبة: ' : 'Occasion: ') + t(x.occ));
    if (x.dep) {
      out.push((ar ? 'العربون المطلوب: ' : 'Deposit to confirm: ') + f(x.dep));
      const pm = (S().biz.pay_methods || {}), how = [pm.whish ? 'Whish ' + pm.whish : '', pm.omt ? 'OMT ' + pm.omt : ''].filter(Boolean).join(' · ');
      if (how) out.push((ar ? 'دفع العربون عبر: ' : 'Pay the deposit by: ') + how);
    }
    return out;
  }
  function trackHtml(o) {
    if (!o || !o.delivery_date) return '';
    const f = S().fmt, dep = Number(o.deposit_amount) || 0;
    return `<div class="po-track">📅 <b>${t('Needed on')}:</b> ${esc(nice(o.delivery_date))}${o.delivery_time ? ' · ' + esc(o.delivery_time) : ''}${o.occasion ? `<br>🎉 <b>${t('Occasion')}:</b> ${esc(t(o.occasion))}` : ''}${dep ? `<br>💰 <b>${t('Deposit')}:</b> ${f(dep)} — ${o.deposit_status === 'paid' ? '✅ ' + t('paid') : '⏳ ' + t('not paid yet')}` : ''}</div>`;
  }
  window.MCPreorder = { active: () => !!cfg(), mount, refresh, summaryRows, extras, waLines, trackHtml, deposit, earliest };
})();
