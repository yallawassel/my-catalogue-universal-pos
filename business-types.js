/* Raffi admin — business types.
   Each shop picks its type (sign-up or Settings). The product form then shows only the fields
   that type needs, with wording that fits it. Nothing is deleted: hidden fields keep their values,
   and "Other / everything" (or no type, like the existing shops) shows the full form. */
(() => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SIMPLE = 'Enter the name, category, price and photos — that is all you need. Extra photos and options are below.';

  // hide groups: barcode, sku, posid, unit1 (unit name, price stays), unit2, pieces, wholesale
  const TYPES = {
    restaurant: { icon: '🍽️', en: 'Restaurant / snack', ar: 'مطعم / سناك', tpl: 'restaurant', hide: ['barcode', 'sku', 'posid', 'pieces', 'wholesale', 'variants'], unit: 'Portion', unit1: 'Size / portion', unit2: 'Optional second size (e.g. Large)', name: 'Chicken shawarma plate', desc: 'Ingredients / details', descPh: 'Ingredients, spicy level, allergens…', hint: SIMPLE },
    catering: { icon: '🥂', en: 'Catering & events', ar: 'كيترينغ ومناسبات', tpl: 'events', hide: ['barcode', 'sku', 'posid', 'pieces', 'wholesale', 'variants'], unit: 'Person', unit1: 'Priced per', unit2: 'Optional second option (e.g. Tray of 20)', name: 'Wedding buffet — menu A', desc: 'Menu / what is included', descPh: 'Dishes, minimum guests, service, delivery and set-up…', hint: SIMPLE },
    bakery: { icon: '🥐', en: 'Bakery & café', ar: 'فرن وكافيه', tpl: 'bakery', hide: ['barcode', 'sku', 'posid', 'pieces', 'wholesale'], unit: 'Piece', unit1: 'Sold by', unit2: 'Optional box (e.g. Box of 12)', name: 'Butter croissant', desc: 'Details', descPh: 'Ingredients, size, allergens…', hint: SIMPLE },
    sweets: { icon: '🍫', en: 'Sweets & chocolate', ar: 'حلو وشوكولا', tpl: 'chocolate', hide: ['barcode', 'sku', 'posid', 'pieces', 'wholesale', 'unit1'], unit: 'Piece', unit2: 'Optional box / tray (e.g. Box of 24)', name: 'Chocolate gift box', desc: 'Details', descPh: 'Flavours, decoration, message on the gift, made-to-order time…', hint: SIMPLE },
    fashion: { icon: '👗', en: 'Clothes & fashion', ar: 'تياب وفاشن', tpl: 'fashion', hide: ['posid', 'pieces', 'wholesale', 'unit1', 'unit2'], unit: 'Piece', name: 'Linen summer dress', desc: 'Details', descPh: 'Sizes, colours, material, fit, care…', hint: SIMPLE },
    jewelry: { icon: '💍', en: 'Jewellery & accessories', ar: 'مجوهرات وإكسسوار', tpl: 'luxury', hide: ['barcode', 'posid', 'pieces', 'wholesale', 'unit1', 'unit2'], unit: 'Piece', name: '18K gold ring', desc: 'Details', descPh: 'Material, karat, weight, stones, size…', hint: SIMPLE },
    handmade: { icon: '🕯️', en: 'Handmade & home crafts', ar: 'شغل يدوي وشغل بيت', tpl: 'gifts', hide: ['barcode', 'sku', 'posid', 'pieces', 'wholesale', 'unit1', 'unit2'], unit: 'Piece', name: 'Hand-painted candle', desc: 'Details', descPh: 'Materials, size, colours, made-to-order time, personalisation…', hint: SIMPLE },
    beauty: { icon: '💄', en: 'Beauty & pharmacy', ar: 'تجميل وصيدلية', tpl: 'beauty', hide: ['posid', 'pieces', 'wholesale', 'unit1'], unit: 'Piece', unit2: 'Optional pack (e.g. Pack of 3)', name: 'Vitamin C serum 30 ml', desc: 'Details', descPh: 'Brand, size, skin type, how to use…', hint: SIMPLE },
    electronics: { icon: '📱', en: 'Electronics & phones', ar: 'إلكترونيات وتلفونات', tpl: 'electronics', hide: ['posid', 'pieces', 'wholesale', 'unit1', 'unit2'], unit: 'Piece', name: 'Wireless earbuds', desc: 'Details', descPh: 'Brand, model, colour, warranty, specifications…', hint: SIMPLE },
    minimarket: { icon: '🏪', en: 'Mini market / dekkene', ar: 'دكانة وميني ماركت', tpl: 'minimarket', hide: ['wholesale'], unit: 'Piece', unit2: 'Optional second unit (e.g. Pack of 6)' },
    supermarket: { icon: '🛒', en: 'Supermarket', ar: 'سوبرماركت', tpl: 'supermarket', hide: [], unit: 'Piece' },
    wholesale: { icon: '📦', en: 'Wholesale / distributor', ar: 'تاجر جملة وتوزيع', tpl: 'wholesale', hide: [], unit: 'Box' },
    gifts: { icon: '🎁', en: 'Gifts & occasions', ar: 'هدايا ومناسبات', tpl: 'gifts', hide: ['barcode', 'sku', 'posid', 'pieces', 'wholesale', 'unit1'], unit: 'Piece', unit2: 'Optional size (e.g. Big box)', name: 'Baptism gift box', desc: 'Details', descPh: 'What is inside, colours, names or message, made-to-order time…', hint: SIMPLE },
    florist: { icon: '💐', en: 'Flowers & florist', ar: 'ورد وزهور', tpl: 'gifts', hide: ['barcode', 'sku', 'posid', 'pieces', 'wholesale', 'unit1'], unit: 'Bouquet', unit2: 'Optional size (e.g. Large)', name: 'Red roses bouquet', desc: 'Details', descPh: 'Flowers, colours, size, card message…', hint: SIMPLE },
    perfume: { icon: '🌸', en: 'Perfume & oud', ar: 'عطور وبخور', tpl: 'luxury', hide: ['posid', 'pieces', 'wholesale', 'unit1'], unit: 'Bottle', unit2: 'Optional size (e.g. 100 ml)', name: 'Oud intense 50 ml', desc: 'Notes', descPh: 'Top, heart and base notes, size, for him / for her…', hint: SIMPLE },
    other: { icon: '✨', en: 'Other — show everything', ar: 'غير هيك — كل شي', tpl: 'classic', hide: [] }
  };
  /* admin menu pages each type does not need (a shop linked to its own POS keeps the POS pages) */
  const POSPAGES = ['connector', 'pos'];
  const NAV_HIDE = {
    restaurant: [...POSPAGES, 'stock'], catering: [...POSPAGES, 'stock'], bakery: [...POSPAGES, 'stock'], sweets: [...POSPAGES, 'stock'],
    handmade: [...POSPAGES, 'stock'], gifts: [...POSPAGES, 'stock'], florist: [...POSPAGES, 'stock'], perfume: POSPAGES, fashion: POSPAGES, jewelry: POSPAGES, beauty: POSPAGES, electronics: []
  };
  /* types that usually take orders for a date (pre-orders) */
  const PREORDER_TYPES = ['catering', 'sweets', 'bakery', 'handmade', 'gifts', 'florist'];
  window.MCBizNav = { NAV_HIDE, PREORDER_TYPES };
  const GROUPS = { barcode: ['pBarcode'], sku: ['pSku'], posid: ['pPosId'], unit1: ['pLabel1'], unit2: ['pLabel2', 'pPrice2', 'pSale2', 'pWs2'], wholesale: ['pWs1', 'pWs2'] };
  window.MCBizTypes = TYPES;

  const options = sel => Object.entries(TYPES).map(([k, t]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${t.icon} ${esc(t.en)} · ${esc(t.ar)}</option>`).join('');

  /* ---------- tag the product form fields once ---------- */
  const original = {};
  const labelOf = el => document.querySelector(`label[for="${el.id}"]`) || (el.previousElementSibling && el.previousElementSibling.tagName === 'LABEL' ? el.previousElementSibling : null);
  function tag() {
    Object.entries(GROUPS).forEach(([g, ids]) => ids.forEach(id => { const el = $(id); const w = el && el.parentElement; if (w && !(w.dataset.bt || '').split(' ').includes(g)) w.dataset.bt = ((w.dataset.bt || '') + ' ' + g).trim(); }));
    const pc = $('pcBox'); if (pc) pc.dataset.bt = 'pieces';
    const vr = $('vrBox'); if (vr) vr.dataset.bt = 'variants';
    const keep = (id, what) => { const el = $(id); if (el && !(id + what in original)) original[id + what] = what === 'ph' ? el.placeholder : (labelOf(el) || {}).textContent; };
    ['pName', 'pDescription', 'pLabel2'].forEach(id => keep(id, 'ph'));
    ['pLabel1', 'pLabel2', 'pDescription', 'pPrice1', 'pPrice2'].forEach(id => keep(id, 'lb'));
    const hint = document.querySelector('[data-page-id="product"] > p.hint'); if (hint && !('hint' in original)) original.hint = hint.textContent;
  }
  const css = document.createElement('style');
  css.textContent = Object.keys(Object.assign({ pieces: 1, variants: 1 }, GROUPS)).map(g => `body.bt-no-${g} [data-bt~="${g}"]{display:none!important}`).join('\n') +
    `\n.bt-card{margin:14px 0;padding:14px;border:1px solid var(--line,#dde9e6);border-radius:16px;background:var(--soft,#f6fbfa)}.bt-card select{width:100%}.bt-card .hint{margin:6px 0 0}.bt-tpl{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:10px 0;padding:10px;border-radius:12px;background:#fff;border:1px dashed var(--line,#cfe3de)}.bt-tpl span{flex:1;min-width:200px;font-size:14px}`;
  document.head.appendChild(css);

  let current = undefined;
  function applyType(type) {
    tag();
    const t = TYPES[type] || null;
    Object.keys(Object.assign({ pieces: 1, variants: 1 }, GROUPS)).forEach(g => document.body.classList.toggle('bt-no-' + g, !!(t && t.hide.includes(g))));
    const setLb = (id, txt) => { const el = $(id), lb = el && labelOf(el); if (lb && (txt || original[id + 'lb'])) lb.textContent = txt || original[id + 'lb']; };
    const setPh = (id, txt) => { const el = $(id); if (el) el.placeholder = txt || original[id + 'ph']; };
    setLb('pLabel1', t && t.unit1); setLb('pLabel2', t && t.unit2); setLb('pDescription', t && t.desc);
    setLb('pPrice1', t && t.hide.includes('unit1') ? 'Price' : null); setLb('pPrice2', t && t.hide.includes('unit1') && !t.hide.includes('unit2') ? 'Price of the box / pack' : null);
    setPh('pName', t && t.name); setPh('pDescription', t && t.descPh);
    const hint = document.querySelector('[data-page-id="product"] > p.hint'); if (hint) hint.textContent = (t && t.hint) || original.hint;
    // new product: start with the unit that fits the business
    const l1 = $('pLabel1'); if (t && t.unit && l1 && !$('productId').value && (l1.value === 'Box' || !l1.value)) { l1.value = t.unit; l1.dispatchEvent(new Event('input', { bubbles: true })); }
    current = type;
    if (window.mcDrawOptPresets) window.mcDrawOptPresets();
    document.body.classList.toggle('bt-fashion', type === 'fashion');
    applyNav(type);
    document.dispatchEvent(new CustomEvent('mc:biztype', { detail: { type } }));
  }

  // New products get the right default unit (resetProduct writes "Box").
  (() => {
    const l1 = $('pLabel1'); if (!l1) return;
    const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    Object.defineProperty(l1, 'value', { configurable: true, get() { return native.get.call(l1); },
      set(v) { const t = TYPES[current]; const swap = v === 'Box' && t && t.unit && !$('productId').value; native.set.call(l1, swap ? t.unit : v); if (swap) setTimeout(() => l1.dispatchEvent(new Event('input', { bubbles: true })), 0); } });
  })();

  /* ---------- admin menu: only the pages this business needs ---------- */
  let showAll = false; try { showAll = localStorage.getItem('raffi-nav-all') === '1'; } catch (_) {}
  function applyNav(type) {
    if (window.rfQsApply) try { window.rfQsApply(type); } catch (_) {}
    const A = window.MCAdmin, b = A && A.biz, ext = b && b.main_system === 'external';
    const hide = showAll ? [] : (NAV_HIDE[type] || []).filter(p => !(ext && POSPAGES.includes(p)));
    document.querySelectorAll('.mc-side .mc-nav[data-page]').forEach(el => { el.hidden = hide.includes(el.dataset.page); });
    document.querySelectorAll('.mc-side .mc-nav-group').forEach(g => { // hide a group title left with no visible page
      let n = g.nextElementSibling, any = false;
      while (n && !n.classList.contains('mc-nav-group') && !n.classList.contains('mc-side-foot')) { if (n.classList.contains('mc-nav') && !n.hidden) any = true; n = n.nextElementSibling; }
      g.hidden = !any;
    });
    const tg = $('btShowAll'); if (tg) { tg.checked = showAll; tg.closest('label').hidden = !(NAV_HIDE[type] || []).length; }
  }

  /* ---------- sign-up: ask the type ---------- */
  (() => {
    const c = $('company'); if (!c || $('signupType')) return;
    const box = document.createElement('div');
    box.innerHTML = `<label for="signupType">What kind of business?</label><select id="signupType"><option value="">— Choose —</option>${options('')}</select>`;
    c.parentNode.insertBefore(box.firstElementChild, c); c.parentNode.insertBefore(box.firstElementChild, c);
    $('signupType').addEventListener('change', () => { try { sessionStorage.setItem('raffi-btype', $('signupType').value); } catch (_) {} });
    const go = $('createBusiness');
    if (go) go.addEventListener('click', e => { if (!$('signupType').value) { e.stopImmediatePropagation(); e.preventDefault(); const A = window.MCAdmin; (A && A.setStatus ? A.setStatus : alert)('Choose what kind of business you have.', true); $('signupType').focus(); } }, true);
  })();

  /* ---------- settings: change the type ---------- */
  function settingsCard(b) {
    const anchor = $('editDescription'); if (!anchor) return;
    let card = $('btCard');
    if (!card) {
      card = document.createElement('div'); card.id = 'btCard'; card.className = 'bt-card';
      card.innerHTML = `<label for="btSelect"><b>Type of business</b></label><select id="btSelect"></select><p class="hint">Shows only the product fields and menu pages your business needs, and suggests the catalogue design that fits it. Nothing is deleted — choose “Other” to see everything again.</p>
        <div id="btTpl" class="bt-tpl" hidden></div>
        <label class="sh-check" style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" id="btShowAll" style="width:auto"> Show every page in the menu anyway</label>`;
      anchor.insertAdjacentElement('afterend', card); // must be on the page before the $() lookups below
      $('btShowAll').addEventListener('change', () => { showAll = $('btShowAll').checked; try { localStorage.setItem('raffi-nav-all', showAll ? '1' : '0'); } catch (_) {} applyNav(current); });
      $('btTpl').addEventListener('click', async e => {
        const go = e.target.closest('[data-use-tpl]'); if (!go) return;
        const A = window.MCAdmin, b = A && A.biz, key = go.dataset.useTpl; if (!b || !window.MCTemplates) return;
        go.disabled = true;
        const col = MCTemplates.get(key).color;
        const d = await MC.sb.rpc('mc_saas_update_catalogue_design', { p_business_id: b.id, p_template: key, p_primary_color: col, p_bg_color: '' });
        if (d.error) { go.disabled = false; (A.setStatus || alert)('Could not change the design: ' + d.error.message, true); return; }
        b.catalogue_template = key; b.primary_color = col; tplOffer(b);
        (A.setStatus || (() => {}))('🎨 Your catalogue now uses the “' + MCTemplates.get(key).name + '” design. You can fine-tune it in Storefront design.');
      });
      $('btSelect').addEventListener('change', async () => {
        const v = $('btSelect').value, A = window.MCAdmin, biz = A && A.biz; if (!biz) return;
        const r = await MC.sb.rpc('mc_saas_set_business_type', { p_business_id: biz.id, p_type: v });
        if (r.error) { (A.setStatus || alert)('Could not save: ' + r.error.message, true); return; }
        biz.business_type = v || null; applyType(v); tplOffer(biz); (A.setStatus || (() => {}))('✅ Business type saved: ' + (TYPES[v] ? TYPES[v].en : 'everything shown') + (PREORDER_TYPES.includes(v) && !(biz.preorder_settings && biz.preorder_settings.enabled) ? ' · Tip: turn on Pre-orders in Delivery & payments.' : ''));
      });
    }
    $('btSelect').innerHTML = `<option value=""${b.business_type ? '' : ' selected'}>Not set — show everything</option>` + options(b.business_type || '');
    tplOffer(b); applyNav(b.business_type || '');
  }
  /* suggest the design that fits the type (one tap), when the shop uses another one */
  function tplOffer(b) {
    const box = $('btTpl'); if (!box || !window.MCTemplates) return;
    const t = TYPES[b.business_type], key = t && t.tpl;
    if (!key || key === 'classic' || b.catalogue_template === key) { box.hidden = true; return; }
    const tp = MCTemplates.get(key);
    box.hidden = false;
    box.innerHTML = `<span>${tp.icon} Suggested design for ${esc(t.en)}: <b>${esc(tp.name)}</b> — ${esc(tp.desc)}</span><button type="button" class="btn primary" data-use-tpl="${key}">Use this design</button>`;
  }

  /* ---------- keep in step with the loaded business ---------- */
  let seen = null;
  async function sync() {
    const A = window.MCAdmin, b = A && A.biz; if (!b || !b.id) return;
    let type = b.business_type || '';
    let pending = ''; try { pending = sessionStorage.getItem('raffi-btype') || ''; } catch (_) {}
    if (!type && pending && TYPES[pending]) {
      try { sessionStorage.removeItem('raffi-btype'); } catch (_) {}
      const r = await MC.sb.rpc('mc_saas_set_business_type', { p_business_id: b.id, p_type: pending });
      if (!r.error) {
        type = b.business_type = pending;
        const tpl = TYPES[pending].tpl;
        if (window.MCTemplates && tpl && (!b.catalogue_template || b.catalogue_template === 'classic')) {
          const col = MCTemplates.get(tpl).color;
          const d = await MC.sb.rpc('mc_saas_update_catalogue_design', { p_business_id: b.id, p_template: tpl, p_primary_color: col });
          if (!d.error) { b.catalogue_template = tpl; b.primary_color = col; }
        }
      }
    }
    const key = b.id + '|' + type;
    if (seen !== key) { seen = key; applyType(type); settingsCard(b); }
  }
  setInterval(() => { sync().catch(() => {}); }, 1500);
  addEventListener('load', () => sync().catch(() => {}));
})();
