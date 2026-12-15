/* My Catalogue — storefront extras (v20).
   Arabic / English with right-to-left layout, product pages (gallery, options, related, share, SEO),
   checkout with delivery areas, pickup, discount codes and payment methods, order tracking links,
   and visitor analytics. index.html exposes window.MCShop (biz, products, cart, add, fmt…). */
(function () {
  const AR = {
    'Search products…': 'ابحث عن المنتجات…', 'Search products': 'ابحث عن المنتجات', 'Shop by category': 'تسوّق حسب الفئة', 'Products': 'المنتجات',
    '← Back to all categories': '→ العودة إلى كل الفئات', '← Clear search': '→ مسح البحث', 'Loading catalogue…': 'جارٍ تحميل الكتالوج…',
    'Install App': 'تثبيت التطبيق', 'Business catalogue': 'كتالوج المتجر', 'Your order': 'طلبك', 'Total:': 'المجموع:', 'Your name': 'الاسم',
    'Phone number': 'رقم الهاتف', 'Delivery address': 'عنوان التوصيل', '📍 Share my delivery location': '📍 شارك موقع التوصيل',
    'Location sharing is optional.': 'مشاركة الموقع اختيارية.', 'Order notes': 'ملاحظات الطلب', 'Optional details': 'تفاصيل اختيارية',
    'Send order to WhatsApp': 'أرسل الطلب على واتساب', 'Invoice with photos': 'الطلبية مع الصور', 'Remove': 'إزالة', 'Your cart is empty.': 'سلّتك فارغة.', '🛒 Cart': '🛒 السلة', 'Cart': 'السلة',
    '＋ Add to cart': '＋ أضف إلى السلة', 'Add to cart': 'أضف إلى السلة', 'Add to bag': 'أضف إلى الحقيبة', 'Add to my box': 'أضف إلى علبتي', 'Order it': 'اطلبها قبل', 'day ahead': 'يوم', 'days ahead': 'أيام', 'Made to order': 'حسب الطلب', 'Catering & events': 'كيترينغ ومناسبات', 'View our menus': 'شوف المنيو', 'View the menu': 'شوف المنيو', 'Ask us': 'اسألنا', 'Gallery': 'معرض الصور', 'Our events': 'من مناسباتنا', 'See our menus': 'شوف المنيو', 'Plan my event': 'خطّط لمناسبتي', 'Choose a menu or package': 'اختار منيو أو باكيج', 'Pick the date of your event': 'نقّي تاريخ مناسبتك', 'Tell us your date and guests': 'قلّنا التاريخ وعدد الضيوف', 'Confirm with a deposit': 'أكّد بعربون', 'We confirm on WhatsApp': 'منأكّد معك عالواتساب', 'Menus & packages': 'المنيو والباكيجات', 'See the menu': 'شوف المنيو', 'Quantity': 'الكمية', 'Add to my event': 'زيد عمناسبتي', 'Made with love': 'معمول بحب', 'Shop by occasion': 'تسوّق حسب المناسبة', 'Gift ready': 'جاهزة للهدية', 'Personalised': 'حسب ذوقك', 'Order on WhatsApp': 'اطلب عالواتساب', 'Names, colours or a message? Write them at checkout.': 'أسامي، ألوان أو رسالة؟ اكتبها وقت تأكيد الطلب.', 'Add to gift box': 'زيد عالهدية', 'Add': 'أضف',
    'Price on request': 'السعر عند الطلب', 'Price on request — contact us for a quotation.': 'السعر عند الطلب — تواصل معنا لعرض سعر.',
    'Price on request — contact us.': 'السعر عند الطلب — تواصل معنا.', 'Ask on WhatsApp': 'اسأل على واتساب', 'Packet': 'علبة', 'Box': 'كرتونة', 'Piece': 'قطعة',
    'No products in this category match your search.': 'لا توجد منتجات مطابقة في هذه الفئة.', 'No products match your search.': 'لا توجد منتجات مطابقة لبحثك.',
    'This catalogue has no products yet.': 'لا توجد منتجات في هذا الكتالوج بعد.', 'Add at least one priced item first.': 'أضف منتجًا واحدًا على الأقل أولًا.',
    'Enter your name and phone number.': 'أدخل اسمك ورقم هاتفك.', 'Saving order and preparing WhatsApp message…': 'جارٍ حفظ الطلب وتجهيز رسالة واتساب…',
    'Order saved. Opening WhatsApp…': 'تم حفظ الطلب. جارٍ فتح واتساب…', 'Requesting location permission…': 'جارٍ طلب إذن الموقع…',
    'Could not get location. You can still enter the delivery address.': 'تعذّر تحديد الموقع. يمكنك كتابة العنوان.',
    'Location is not supported on this device.': 'تحديد الموقع غير مدعوم على هذا الجهاز.', 'Your order was prepared. Press': 'تم تجهيز طلبك. اضغط',
    'Send': 'إرسال', 'in WhatsApp to deliver it to': 'في واتساب لإيصاله إلى', 'This item has no price. Please contact the business.': 'هذا المنتج بلا سعر. تواصل مع المتجر.',
    'Out of stock': 'نفد من المخزون', 'Sold out': 'نفد', 'Low stock': 'كمية محدودة', 'Shop now': 'تسوّق الآن', 'Discover': 'اكتشف', 'Categories': 'الفئات',
    'Menu': 'القائمة', 'Our menu': 'قائمتنا', 'Aisles': 'الأقسام', 'Shop all aisles': 'كل الأقسام', 'Our collections': 'مجموعاتنا', 'The collections': 'المجموعات',
    'Browse the latest products': 'تصفّح أحدث المنتجات', 'Welcome to': 'أهلًا بك في', 'Wholesale price list': 'لائحة أسعار الجملة', 'Product': 'المنتج', 'Qty': 'الكمية',
    'Delivery': 'التوصيل', 'Choose your area…': 'اختر منطقتك…', 'Pickup from the store': 'استلام من المحل', 'Home delivery': 'توصيل إلى المنزل',
    'Discount code': 'رمز الخصم', 'Apply': 'تطبيق', 'Payment': 'الدفع', 'Cash on delivery': 'الدفع عند الاستلام', 'Subtotal': 'المجموع الفرعي',
    'Delivery fee': 'رسوم التوصيل', 'Free': 'مجاني', 'Discount': 'الخصم', 'Track my order': 'تتبّع طلبي', 'Pay online now': 'ادفع أونلاين الآن',
    'Description': 'الوصف', 'Read more': 'اقرا أكتر', 'Show less': 'أقل', 'Details': 'التفاصيل', 'Code': 'الكود', 'Barcode': 'الباركود', 'Category': 'الفئة', 'Options': 'الخيارات', 'Choose…': 'اختر…', 'You may also like': 'قد يعجبك أيضًا', 'Share': 'مشاركة', 'Link copied': 'تم نسخ الرابط', 'Back': 'رجوع',
    'Please choose': 'يرجى اختيار', 'Sold out': 'نفدت الكمية', 'Only a few left': 'باقي كم قطعة بس', 'In stock': 'متوفر', 'Please fill in': 'يرجى تعبئة', 'optional': 'اختياري', 'Write here…': 'اكتب هون…',
    'Send my order by': 'أرسل طلبي عبر', 'WhatsApp': 'واتساب', 'Phone call': 'اتصال هاتفي', 'Telegram': 'تيليغرام', 'Here, on this page': 'هنا من الصفحة',
    'Send order': 'أرسل الطلب', 'Send order by Telegram': 'أرسل الطلب على تيليغرام', 'Send order, then call': 'أرسل الطلب ثم اتصل',
    'Order received!': 'تم استلام طلبك!', 'Order number': 'رقم الطلب', 'will contact you on': 'سيتواصل معك على', 'Call the shop now': 'اتصل بالمحل الآن',
    'Your order is copied. Paste it in the Telegram chat with': 'تم نسخ طلبك. الصقه في محادثة تيليغرام مع', 'and press Send.': 'واضغط إرسال.',
    'Open Telegram': 'افتح تيليغرام', 'Copy my order again': 'انسخ طلبي مرة ثانية', 'Saving your order…': 'جارٍ حفظ طلبك…', 'Please choose your delivery area.': 'يرجى اختيار منطقة التوصيل.', 'Order status': 'حالة الطلب',
    'New': 'جديد', 'Confirmed': 'مؤكد', 'Preparing': 'قيد التحضير', 'Ready': 'جاهز', 'On the way': 'في الطريق', 'Delivered': 'تم التسليم', 'Cancelled': 'ملغى',
    'Order not found. Check the link you received.': 'الطلب غير موجود. تحقّق من الرابط.', 'Your driver': 'السائق', 'Delivery by': 'التوصيل مع', 'Driver location': 'موقع السائق', 'updated': 'آخر تحديث', 'Open the map': 'افتح الخريطة', 'Received by': 'استلمها', 'Back to the catalogue': 'العودة إلى الكتالوج',
    'Sold out': 'نفد', 'from': 'ابتداءً من', 'Menu': 'القائمة', 'Delivery': 'التوصيل', 'Pickup available': 'استلام من المحل', 'Free delivery': 'توصيل مجاني', 'Order on WhatsApp': 'اطلب على واتساب',
    'Bank transfer': 'تحويل مصرفي', 'Card / online payment': 'بطاقة / دفع أونلاين', 'Whish Money': 'Whish Money', 'OMT': 'OMT', 'Quantity': 'الكمية'
  };
  const RX = [
    [/^(\d+) products?$/, m => m[1] + ' منتج'], [/^(\d+) items?$/, m => m[1] + ' قطعة'],
    [/^Results for “(.*)”$/, m => 'نتائج «' + m[1] + '»'], [/^✓ (\d+) items? added to cart$/, m => '✓ أُضيف ' + m[1] + ' إلى السلة'],
    [/^Only (\d+) left$/, m => 'بقي ' + m[1] + ' فقط'], [/^Offer until (.*)$/, m => 'العرض حتى ' + m[1]], [/^Prices in (.*)$/, m => 'الأسعار بـ ' + m[1]],
    [/^See all (.*)$/, m => 'عرض الكل ' + m[1]], [/^Shop (.*)$/, m => 'تسوّق ' + m[1]], [/^Discover (.*)$/, m => 'اكتشف ' + m[1]],
    [/^(.*) \+ prices to confirm$/, m => m[1] + ' + أسعار للتأكيد'], [/^Location added\. Accuracy about (\d+) m\.$/, m => 'تمت إضافة الموقع. الدقة حوالي ' + m[1] + ' م.']
  ];
  const STATUS = ['new', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered'];
  const STATUS_LABEL = { new: 'New', confirmed: 'Confirmed', preparing: 'Preparing', ready: 'Ready', out_for_delivery: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled' };
  let lang = 'en', zones = [], disc = null, pay = 'cash', chan = '', zone = '', session = '', lastTitle = '', ready = false;
  const $ = id => document.getElementById(id);
  const S = () => window.MCShop;
  const t = s => (lang === 'ar' && AR[s]) || s;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  const store = { get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} } };

  /* ---------- language ---------- */
  function trText(s) {
    const k = s.trim(); if (!k) return null;
    if (AR[k]) return s.replace(k, AR[k]);
    for (const [re, f] of RX) { const m = k.match(re); if (m) return s.replace(k, f(m)); }
    return null;
  }
  function translate(root) {
    if (lang !== 'ar' || !root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement && !n.parentElement.closest('script,style,[data-no-tr]') ? 1 : 2 });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach(n => { const r = trText(n.nodeValue); if (r !== null && r !== n.nodeValue) n.nodeValue = r; });
    (root.querySelectorAll ? root.querySelectorAll('[placeholder],[aria-label]') : []).forEach(el => {
      ['placeholder', 'aria-label'].forEach(a => { const v = el.getAttribute(a); if (v && AR[v.trim()]) el.setAttribute(a, AR[v.trim()]); });
    });
  }
  function startTranslator() {
    if (lang !== 'ar') return;
    translate(document.body);
    new MutationObserver(ms => ms.forEach(m => {
      if (m.type === 'characterData') { const r = trText(m.target.nodeValue); if (r !== null && r !== m.target.nodeValue) m.target.nodeValue = r; }
      else m.addedNodes.forEach(n => n.nodeType === 3 ? (() => { const r = trText(n.nodeValue); if (r !== null && r !== n.nodeValue) n.nodeValue = r; })() : translate(n));
    })).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  function chooseLang(biz) {
    const q = new URLSearchParams(location.search).get('lang');
    lang = (q === 'ar' || q === 'en') ? q : (store.get('mc-lang-' + biz.id) || biz.default_language || 'en');
    if (lang !== 'ar') lang = 'en';
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.body.classList.toggle('mc-rtl', lang === 'ar');
  }
  function langButton(biz) {
    if ($('mcLang')) return;
    const b = document.createElement('button'); b.id = 'mcLang'; b.type = 'button'; b.className = 'mc-lang'; b.dataset.noTr = '1';
    b.textContent = lang === 'ar' ? 'English' : 'عربي';
    b.onclick = () => { store.set('mc-lang-' + biz.id, lang === 'ar' ? 'en' : 'ar'); const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.href; };
    const brand = document.querySelector('header .brand'); if (brand) brand.appendChild(b);
  }
  // swap in Arabic names before the catalogue is drawn (index.html calls this)
  function localize(products, cats) {
    const biz = S() && S().biz; if (!biz) return;
    chooseLang(biz);
    if (lang !== 'ar') return;
    const map = {};
    (cats || []).forEach(c => { if (c.name_ar && c.name_ar.trim()) { map[c.name] = c.name_ar.trim(); c.name = c.name_ar.trim(); } });
    (products || []).forEach(p => {
      p.name_en = p.name_en || p.name;
      if (p.name_ar && p.name_ar.trim()) p.name = p.name_ar.trim();
      if (p.description_ar && p.description_ar.trim()) p.description = p.description_ar.trim();
      if (map[p.category]) p.category = map[p.category];
      ['label1', 'label2'].forEach(k => { if (p[k] && AR[p[k]]) p[k] = AR[p[k]]; });
    });
  }

  /* ---------- analytics ---------- */
  function ev(kind, productId, ref) {
    const biz = S() && S().biz; if (!biz || !window.MC || new URLSearchParams(location.search).get('mcpreview') === '1') return;
    try { MC.sb.rpc('mc_saas_track', { p_business_id: biz.id, p_kind: kind, p_product_id: productId || null, p_session: session, p_ref: ref || null }).then(() => {}, () => {}); } catch (_) {}
  }
  function visitRef() {
    const q = new URLSearchParams(location.search), u = q.get('utm_source') || q.get('ref');
    if (u) return u.slice(0, 60);
    try { const h = document.referrer && new URL(document.referrer).hostname; if (h && h !== location.hostname) return h.replace(/^www\./, '').replace(/^l\.|^lm\.|^m\./, ''); } catch (_) {}
    return null;
  }

  /* ---------- product page ---------- */
  function gallery(p) { return [...new Set([p.image, ...(Array.isArray(p.images) ? p.images : [])].filter(Boolean))]; }
  /* ---------- colours / sizes with their own stock ---------- */
  let variants = null, varLoading = null;
  function loadVariants() {
    if (variants || varLoading || !S() || !S().biz || !window.MC) return varLoading;
    varLoading = MC.sb.rpc('mc_saas_variant_status', { p_business_id: S().biz.id }).then(r => {
      variants = {}; (r.data || []).forEach(v => { (variants[v.product_id] = variants[v.product_id] || []).push(v); });
      if (cur && $('mcPdp') && !$('mcPdp').hidden && variants[cur.id]) { draw(); updVariant(); }
    }, () => { variants = {}; });
    return varLoading;
  }
  const varOf = p => (variants && variants[p.id]) || [];
  const choiceIdx = p => optionList(p).map((o, i) => (!o.type || o.type === 'choice') ? i : -1).filter(i => i >= 0).slice(0, 2);
  function curVariant() {
    const p = cur, vs = varOf(p); if (!vs.length) return { has: false };
    const idx = choiceIdx(p), vals = idx.map(i => { const el = $('mcPdp').querySelector(`select[data-opt="${i}"]`); return el ? el.value : ''; });
    if (vals.some(v => !v)) return { has: true, done: false };
    const label = vals.join(' / ');
    return { has: true, done: true, label, v: vs.find(x => x.label === label) };
  }
  function updVariant() {
    const st = $('mcVarSt'); if (!st || !cur) return;
    const c = curVariant(), add = $('mcPdp').querySelector('[data-pdp=add]');
    if (!c.has) { st.innerHTML = ''; return; }
    const p = cur, idx = choiceIdx(p), vs = varOf(p);
    // grey out values that are sold out everywhere
    idx.forEach((i, k) => { const sel = $('mcPdp').querySelector(`select[data-opt="${i}"]`); if (!sel) return;
      [...sel.options].forEach(o => { const val = o.getAttribute('value') || ''; if (!val) return; o.value = val; const rel = vs.filter(v => (v.label.split(' / ')[k] || '') === val); const out = rel.length && rel.every(v => v.status === 'out'); o.disabled = !!out; o.textContent = val + (out ? ' — ' + t('Sold out') : ''); }); });
    if (!c.done) { st.innerHTML = ''; if (add) add.disabled = false; return; }
    const v = c.v;
    st.className = 'mc-var-st ' + (!v || v.status === 'out' ? 'out' : v.status);
    st.textContent = !v || v.status === 'out' ? '✕ ' + t('Sold out') : v.status === 'low' ? '⚠ ' + t('Only a few left') : '✓ ' + t('In stock');
    if (add) add.disabled = !v || v.status === 'out';
    if (v && v.image) { const i = gallery(p).indexOf(v.image); if (i >= 0) galGo(i); }
    else { // same colour, any size, with a photo
      const first = c.label.split(' / ')[0], w = vs.find(x => x.image && x.label.split(' / ')[0] === first); if (w) { const i = gallery(p).indexOf(w.image); if (i >= 0) galGo(i); } }
  }
  const FREE_OPT = ['text', 'number', 'date'];
  function optionList(p) { return (Array.isArray(p.options) ? p.options : []).filter(o => o && o.name && (FREE_OPT.includes(o.type) || (Array.isArray(o.values) && o.values.length))); }
  function needsOptions(p) { return optionList(p).length > 0; }
  function optField(o, i) {
    const req = o.required !== false, star = req ? ' *' : ` <small>(${t('optional')})</small>`;
    if (o.type === 'multi') return `<div class="mc-opt mc-opt-multi" data-optbox="${i}"><span>${esc(o.name)}${star}</span><div class="mc-opt-chips">${o.values.map(v => `<label><input type="checkbox" data-optm="${i}" value="${esc(v)}"><b>${esc(v)}</b></label>`).join('')}</div></div>`;
    if (o.type === 'text') return `<label class="mc-opt"><span>${esc(o.name)}${star}</span><input type="text" data-opt="${i}" maxlength="120" placeholder="${esc(t('Write here…'))}"></label>`;
    if (o.type === 'number') return `<label class="mc-opt"><span>${esc(o.name)}${star}</span><input type="number" inputmode="numeric" min="1" step="1" data-opt="${i}"></label>`;
    if (o.type === 'date') return `<label class="mc-opt"><span>${esc(o.name)}${star}</span><input type="date" data-opt="${i}" min="${new Date().toISOString().slice(0, 10)}"></label>`;
    return `<label class="mc-opt"><span>${esc(o.name)}${star}</span><select data-opt="${i}"><option value="">${t('Choose…')}</option>${o.values.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select></label>`;
  }
  function meta(attr, key, val) {
    let m = document.querySelector(`meta[${attr}="${key}"]`);
    if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.appendChild(m); }
    m.setAttribute('content', val || '');
  }
  function productUrl(p) { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('shop', S().biz.slug); u.searchParams.set('p', p.id); return u.href; }
  function seo(p) {
    const biz = S().biz, imgs = gallery(p);
    if (!lastTitle) lastTitle = document.title;
    document.title = p.name + ' · ' + biz.company_name;
    const d = (p.description || (p.name + ' — ' + biz.company_name)).slice(0, 160);
    meta('name', 'description', d); meta('property', 'og:title', p.name); meta('property', 'og:description', d); meta('property', 'og:type', 'product');
    if (imgs[0]) meta('property', 'og:image', imgs[0]); meta('property', 'og:url', productUrl(p));
    let ld = $('mcLd'); if (!ld) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.id = 'mcLd'; document.head.appendChild(ld); }
    const price = [p.price1, p.price2].map(Number).find(Number.isFinite);
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description || undefined, image: imgs, sku: p.sku || undefined, gtin: p.barcode || undefined,
      brand: { '@type': 'Brand', name: biz.company_name }, offers: price === undefined ? undefined : { '@type': 'Offer', price, priceCurrency: biz.currency === 'LBP' ? 'LBP' : 'USD', url: productUrl(p),
        availability: p.soldOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock' } });
  }
  function unseo() { if (lastTitle) document.title = lastTitle; const ld = $('mcLd'); if (ld) ld.remove(); }
  function ensurePdp() {
    let el = $('mcPdp'); if (el) return el;
    el = document.createElement('section'); el.id = 'mcPdp'; el.className = 'mc-pdp'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    document.body.appendChild(el);
    el.addEventListener('click', onPdpClick); el.addEventListener('change', e => { if (e.target.matches('.mc-opt select')) updVariant();
      if (e.target.matches('.mc-opt select, .mc-opt input')) { e.target.classList.remove('bad'); const bx = e.target.closest('.mc-opt-multi'); if (bx) bx.classList.remove('bad'); } });
    return el;
  }
  let cur = null, curUnit = 1, curQty = 1;
  function open(id, push = true) {
    const p = (S().products || []).find(x => String(x.id) === String(id)); if (!p) return false;
    cur = p; curQty = 1; curUnit = p.price1 != null ? 1 : (p.price2 != null ? 2 : 1);
    if (push) { const u = new URL(location.href); u.searchParams.set('p', p.id); u.searchParams.delete('order'); u.searchParams.delete('t'); history.pushState({ ...(history.state || {}), mcOverlay: 'pdp', pid: p.id }, '', u.href); }
    loadVariants();
    const el = ensurePdp(); draw(); el.hidden = false; setTimeout(updVariant, 0); el.scrollTop = 0; document.body.classList.add('mc-noscroll');
    seo(p); ev('product_view', p.id); return true;
  }
  document.addEventListener('click', e => { const n = e.target.closest('#products .product .name, #products .product .desc'); if (!n) return; const a = n.closest('.product'); const k = a && a.querySelector('[data-id],[data-add],[data-zoom]'); let id = k && (k.dataset.id || k.dataset.add); if (!id && k && k.dataset.zoom != null) { const pr = (S().products || [])[Number(k.dataset.zoom)]; id = pr && pr.id; } if (id) open(id); });
  function closePdp() { const el = $('mcPdp'); if (el) el.hidden = true; document.body.classList.remove('mc-noscroll'); cur = null; unseo(); }
  function draw() {
    const p = cur, { fmt } = S(), biz = S().biz, imgs = gallery(p);
    const units = [[p.label1 || 'Packet', p.price1, 1, p.was1], [p.label2 || 'Box', p.price2, 2, p.was2]].filter(x => x[1] != null && String(x[1]).trim() !== '');
    const opts = optionList(p);
    const rel = (S().products || []).filter(x => x.id !== p.id && x.category === p.category).slice(0, 8);
    const quote = !units.length;
    const wa = String(biz.whatsapp || '').replace(/\D/g, '');
    $('mcPdp').innerHTML = `<div class="mc-pdp-top"><button type="button" class="mc-pdp-close" data-pdp="close">${lang === 'ar' ? '→' : '←'} ${t('Back')}</button><button type="button" class="mc-pdp-share" data-pdp="share">⤴ ${t('Share')}</button></div>
      <div class="mc-pdp-body"><div class="mc-pdp-gal">${imgs.length ? `<div class="mc-gal"><div class="mc-gal-track" id="mcGalTrack">${imgs.map((s, i) => `<img src="${esc(s)}" alt="${esc(p.name)}" ${i ? 'loading="lazy"' : 'id="mcPdpMain"'} data-gal="${i}">`).join('')}</div>
      ${imgs.length > 1 ? `<span class="mc-gal-count" id="mcGalCount">1 / ${imgs.length}</span><button type="button" class="mc-gal-nav prev" data-gal-step="-1" aria-label="Previous photo">‹</button><button type="button" class="mc-gal-nav next" data-gal-step="1" aria-label="Next photo">›</button><div class="mc-gal-dots">${imgs.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div>` : `<div class="mc-pdp-ph">${esc(p.name.slice(0, 1))}</div>`}
      ${imgs.length > 1 ? `<div class="mc-pdp-thumbs">${imgs.map((s, i) => `<button type="button" data-img="${i}" class="${i ? '' : 'on'}"><img src="${esc(s)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</div>
      <div class="mc-pdp-info"><div class="mc-pdp-cat">${esc(p.category || '')}</div><h2>${esc(p.name)}</h2>
      ${p.soldOut ? `<div class="mc-pdp-out">${t('Out of stock')}</div>` : (p.stockStatus === 'low_stock' ? `<div class="mc-pdp-low">${t('Low stock')}</div>` : '')}
      ${units.length ? `<div class="mc-pdp-units">${units.map(([l, v, u, was]) => `<button type="button" data-unit-pdp="${u}" class="${curUnit === u ? 'on' : ''}"><span>${esc(l)}</span><b>${fmt(v)}</b>${was ? `<s>${fmt(was)}</s>` : ''}</button>`).join('')}</div>` : `<p class="mc-pdp-quote">${t('Price on request')}</p>`}
      ${opts.map((o, i) => optField(o, i)).join('')}<div class="mc-var-st" id="mcVarSt"></div>
      ${p.soldOut ? '' : `<div class="mc-pdp-buy"><div class="mc-pdp-qty"><button type="button" data-q="-1">−</button><b id="mcPdpQty">${curQty}</b><button type="button" data-q="1">+</button></div>
        <button type="button" class="mc-pdp-add" data-pdp="add">${quote ? t('Ask on WhatsApp') : t('＋ Add to cart')}</button></div>`}
      ${p.description ? (() => { const long = String(p.description).length > 280 || String(p.description).split('\n').length > 5; return `<section class="mc-pdp-sec"><h3>${t('Description')}</h3><div class="mc-pdp-desc${long ? ' clamp' : ''}" id="mcPdpDesc">${String(p.description).split(/\n{2,}/).map(x => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`).join('')}</div>${long ? `<button type="button" class="mc-pdp-more" data-pdp="more">${t('Read more')} ▾</button>` : ''}</section>`; })() : ''}
      ${p.sku || p.barcode || p.category ? `<section class="mc-pdp-sec mc-pdp-specs"><h3>${t('Details')}</h3>${p.category ? `<div><span>${t('Category')}</span><b>${esc(p.category)}</b></div>` : ''}${p.sku ? `<div><span>${t('Code')}</span><b dir="ltr">${esc(p.sku)}</b></div>` : ''}${p.barcode && p.barcode !== p.sku ? `<div><span>${t('Barcode')}</span><b dir="ltr">${esc(p.barcode)}</b></div>` : ''}</section>` : ''}
      ${wa ? `<a class="mc-pdp-wa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent((lang === 'ar' ? 'مرحبا، عندي سؤال عن: ' : 'Hello, I have a question about: ') + p.name + '\n' + productUrl(p))}">💬 ${t('Ask on WhatsApp')}</a>` : ''}
      </div></div>
      ${rel.length ? `<h3 class="mc-pdp-rel-t"><span>${t('You may also like')}</span></h3><div class="mc-pdp-rel">${rel.map(r => `<button type="button" data-open="${esc(r.id)}">${r.image ? `<img src="${esc(r.image)}" alt="" loading="lazy">` : `<span class="mc-pdp-ph">${esc(r.name.slice(0, 1))}</span>`}<b>${esc(r.name)}</b><small>${[r.price1, r.price2].map(Number).find(Number.isFinite) !== undefined ? fmt([r.price1, r.price2].map(Number).find(Number.isFinite)) : t('Price on request')}</small></button>`).join('')}</div>` : ''}`;
  }
  /* ---------- photo gallery (swipe, arrows, dots, counter) ---------- */
  function galIdx() { const t = $('mcGalTrack'); return t ? Math.round(t.scrollLeft / Math.max(1, t.clientWidth)) * (document.dir === 'rtl' || getComputedStyle(t).direction === 'rtl' ? -1 : 1) : 0; }
  function galGo(i) {
    const t = $('mcGalTrack'); if (!t) return; const n = t.children.length; i = (i + n) % n;
    const rtl = getComputedStyle(t).direction === 'rtl';
    t.scrollTo({ left: (rtl ? -1 : 1) * i * t.clientWidth, behavior: 'smooth' }); galMark(i);
  }
  function galMark(i) {
    const el = $('mcPdp'); if (!el) return;
    const c = $('mcGalCount'); if (c) c.textContent = (i + 1) + ' / ' + el.querySelectorAll('#mcGalTrack img').length;
    el.querySelectorAll('.mc-gal-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    el.querySelectorAll('.mc-pdp-thumbs button').forEach((x, k) => x.classList.toggle('on', k === i));
  }
  document.addEventListener('scroll', e => { if (e.target && e.target.id === 'mcGalTrack') { clearTimeout(galMark.t); galMark.t = setTimeout(() => galMark(Math.abs(galIdx())), 60); } }, true);

  /* ---------- hide black bars on letterboxed photos (screenshots / WhatsApp images) ---------- */
  const barCache = new Map();
  function barsBox(im) {
    const W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 240 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, dark = i => d[i + 3] > 200 && Math.max(d[i], d[i + 1], d[i + 2]) < 28;
    const row = y => { let n = 0; for (let i = 0; i < w; i++) if (dark((y * w + i) * 4)) n++; return n >= w * .97; };
    const col = (cx, y0, y1) => { let n = 0; for (let y = y0; y < y1; y++) if (dark((y * w + cx) * 4)) n++; return n >= (y1 - y0) * .97; };
    let t = 0, b = h; while (t < h && row(t)) t++; while (b > t && row(b - 1)) b--;
    let l = 0, r = w; while (l < w && col(l, t, b)) l++; while (r > l && col(r - 1, t, b)) r--;
    if (r - l < w * .3 || b - t < h * .3 || (r - l) * (b - t) > w * h * .9) return null;
    return { x: l / k, y: t / k, w: (r - l) / k, h: (b - t) / k };
  }
  function unbar(img) {
    const src = img.currentSrc || img.src; if (!src || img.dataset.unbar || !/\/storage\/v1\/object\/public\//.test(src)) return;
    img.dataset.unbar = '1';
    const go = () => {
      const W = img.naturalWidth, H = img.naturalHeight; if (!W || !H || Math.max(W, H) / Math.min(W, H) < 1.45) return; // only very tall/wide pictures
      let job = barCache.get(src);
      if (!job) {
        job = new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { try { const box = barsBox(im); if (!box) return res(null);
          const s = Math.min(1, 1000 / Math.max(box.w, box.h)), c = document.createElement('canvas'); c.width = Math.round(box.w * s); c.height = Math.round(box.h * s);
          c.getContext('2d').drawImage(im, box.x, box.y, box.w, box.h, 0, 0, c.width, c.height); c.toBlob(b => res(b ? URL.createObjectURL(b) : null), 'image/webp', .9);
        } catch (_) { res(null); } }; im.onerror = () => res(null); im.src = src; });
        barCache.set(src, job);
      }
      job.then(u => { if (u && img.isConnected) img.src = u; });
    };
    if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  }
  function unbarAll() { document.querySelectorAll('img:not([data-unbar])').forEach(unbar); }

  /* ---------- "📷 N" badge on product cards that have several photos ---------- */
  function badges() {
    try { unbarAll(); } catch (_) {}
    const list = S() && S().products; if (!list) return;
    document.querySelectorAll('img[data-zoom]:not([data-gal-badge])').forEach(img => {
      img.dataset.galBadge = '1';
      const p = list[Number(img.dataset.zoom)]; if (!p) return;
      const n = gallery(p).length; if (n < 2) return;
      const host = img.parentElement; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      const b = document.createElement('span'); b.className = 'mc-gal-badge'; b.textContent = '📷 ' + n; b.title = n + ' photos';
      img.insertAdjacentElement('afterend', b);
    });
  }
  if (typeof document !== 'undefined' && document.addEventListener) { document.addEventListener('mc:ready', () => setTimeout(badges, 30)); if (typeof setTimeout !== 'undefined') setTimeout(badges, 0); }
  if (typeof MutationObserver !== 'undefined') new MutationObserver(() => { clearTimeout(badges.t); badges.t = setTimeout(badges, 30); }).observe(document.documentElement, { childList: true, subtree: true });

  function onPdpClick(e) {
    const b = e.target.closest('button,[data-open]'); if (!b) return;
    const p = cur; if (!p) return;
    if (b.dataset.pdp === 'close') { if (history.state && history.state.mcOverlay === 'pdp') history.back(); else closePdp(); return; }
    if (b.dataset.img !== undefined) { galGo(Number(b.dataset.img)); return; }
    if (b.dataset.galStep) { galGo(galIdx() + Number(b.dataset.galStep)); return; }
    if (b.dataset.unitPdp) { curUnit = Number(b.dataset.unitPdp); $('mcPdp').querySelectorAll('[data-unit-pdp]').forEach(x => x.classList.toggle('on', x === b)); return; }
    if (b.dataset.q) { curQty = Math.max(1, Math.min(999, curQty + Number(b.dataset.q))); $('mcPdpQty').textContent = curQty; return; }
    if (b.dataset.open) { open(b.dataset.open, false); history.replaceState({ ...(history.state || {}), mcOverlay: 'pdp', pid: b.dataset.open }, '', productUrl(cur)); $('mcPdp').scrollTop = 0; return; }
    if (b.dataset.pdp === 'more') { const d = $('mcPdpDesc'); if (d) { const open = d.classList.toggle('clamp') === false; b.textContent = open ? t('Show less') + ' ▴' : t('Read more') + ' ▾'; } return; }
    if (b.dataset.pdp === 'share') {
      const url = productUrl(p);
      if (window.MCShare) { const u = [[p.label1, p.price1], [p.label2, p.price2]].find(x => x[1] != null && String(x[1]).trim() !== '' && Number.isFinite(Number(x[1])));
        MCShare.open({ biz: S().biz, product: { id: p.id, name: p.name, image: gallery(p)[0] || p.image }, price: u ? (u[0] ? u[0] + ' ' : '') + S().fmt(Number(u[1])) : '', url }); return; }
      if (navigator.share) navigator.share({ title: p.name, url }).catch(() => {});
      else { try { navigator.clipboard.writeText(url); } catch (_) {} S().toast(t('Link copied')); }
      return;
    }
    if (b.dataset.pdp === 'add') {
      const opts = optionList(p), picked = [];
      const root = $('mcPdp');
      for (let i = 0; i < opts.length; i++) {
        const o = opts[i], req = o.required !== false;
        let val = '';
        if (o.type === 'multi') { val = [...root.querySelectorAll(`[data-optm="${i}"]:checked`)].map(x => x.value).join(' + '); }
        else { const el = root.querySelector(`[data-opt="${i}"]`); val = el ? String(el.value || '').trim().replace(/[\r\n,]+/g, ' ') : ''; }
        if (!val) {
          if (!req) continue;
          const el = root.querySelector(`[data-opt="${i}"]`) || root.querySelector(`[data-optbox="${i}"]`);
          if (el) { el.classList.add('bad'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (el.focus) el.focus(); }
          S().toast(t(o.type === 'text' || o.type === 'number' || o.type === 'date' ? 'Please fill in' : 'Please choose') + ' ' + o.name); return;
        }
        picked.push(o.name + ': ' + val);
      }
      const cv = curVariant();
      if (cv.has && (!cv.done || !cv.v || cv.v.status === 'out')) { S().toast(cv.done ? t('Sold out') + ' — ' + cv.label : t('Please choose') + ' ' + optionList(p).filter((o, i) => choiceIdx(p).includes(i)).map(o => o.name).join(' / ')); return; }
      if (S().add(p, curUnit, curQty, picked.join(', '), cv.has ? cv.label : '')) { if (history.state && history.state.mcOverlay === 'pdp') history.back(); else closePdp(); }
    }
  }

  /* ---------- checkout ---------- */
  function payMethods() {
    const pm = (S().biz.pay_methods && typeof S().biz.pay_methods === 'object') ? S().biz.pay_methods : {};
    const list = [['cash', t('Cash on delivery'), '']];
    if (pm.whish) list.push(['whish', 'Whish Money', pm.whish]);
    if (pm.omt) list.push(['omt', 'OMT', pm.omt]);
    if (pm.bank) list.push(['bank', t('Bank transfer'), pm.bank]);
    if (pm.link) list.push(['card', t('Card / online payment'), '']);
    return list;
  }
  function subtotal() { return (S().cart || []).reduce((s, x) => s + (x.quote ? 0 : x.qty * x.price), 0); }
  function calc() {
    const sub = subtotal(), z = zones.find(x => x.id === zone);
    let fee = z ? ((z.free_over != null && sub >= Number(z.free_over)) ? 0 : Number(z.fee || 0)) : 0, d = 0;
    if (disc) { if (disc.kind === 'percent') d = Math.round(sub * Math.min(100, Number(disc.value)) ) / 100; else if (disc.kind === 'amount') d = Math.min(Number(disc.value), sub); else fee = 0; }
    return { sub, fee, d, total: Math.round((sub - d + fee) * 100) / 100, z };
  }
  // How the customer sends the order: chosen by the shop in admin (WhatsApp stays the default).
  function channels() {
    const b = S().biz, oc = (b.order_channels && typeof b.order_channels === 'object') ? b.order_channels : { whatsapp: true }, out = [];
    if (oc.whatsapp !== false && String(b.whatsapp || '').replace(/\D/g, '')) out.push('whatsapp');
    if (oc.call && oc.phone) out.push('call');
    if (oc.telegram) out.push('telegram');
    if (oc.inapp) out.push('inapp');
    return out.length ? out : ['inapp'];
  }
  const CH_LABEL = { whatsapp: '💬 WhatsApp', call: '📞 Phone call', telegram: '✈️ Telegram', inapp: '🛎️ Here, on this page' };
  const CH_BTN = { whatsapp: 'Send order to WhatsApp', call: 'Send order, then call', telegram: 'Send order by Telegram', inapp: 'Send order' };
  function chLabel(c) { const [ic, ...rest] = CH_LABEL[c].split(' '); return ic + ' ' + t(rest.join(' ')); }
  function setSendLabel() { const btn = $('sendOrder'); if (btn) btn.textContent = t(CH_BTN[channel()]); }
  function channel() { const l = channels(); return l.includes(chan) ? chan : l[0]; }
  function buildCheckout() {
    const box = document.querySelector('#cartModal .checkout'); if (!box || $('mcCo')) return;
    const biz = S().biz, pickup = biz.pickup_enabled !== false;
    const div = document.createElement('div'); div.id = 'mcCo'; div.className = 'mc-co';
    const zoneOpts = zones.length ? `<option value="">${t('Choose your area…')}</option>` + zones.map(z => `<option value="${esc(z.id)}">${esc(lang === 'ar' && z.name_ar ? z.name_ar : z.name)} — ${Number(z.fee) ? S().fmt(z.fee) : t('Free')}${z.eta ? ' · ' + esc(z.eta) : ''}</option>`).join('') : `<option value="delivery">${t('Home delivery')}</option>`;
    const pms = payMethods();
    div.innerHTML = `<label>${t('Delivery')}<select id="mcZone">${zoneOpts}${pickup ? `<option value="pickup">${t('Pickup from the store')}</option>` : ''}</select></label><div id="mcZoneHint" class="desc"></div>
      <div class="mc-code"><input id="mcCode" placeholder="${t('Discount code')}" autocomplete="off" autocapitalize="characters"><button type="button" id="mcCodeBtn">${t('Apply')}</button></div><div id="mcCodeMsg" class="desc"></div>
      ${pms.length > 1 ? `<div class="mc-pay"><b>${t('Payment')}</b>${pms.map(([v, l, info], i) => `<label class="mc-pay-opt"><input type="radio" name="mcPay" value="${v}" ${i ? '' : 'checked'}> <span>${esc(l)}${info ? `<small>${esc(info)}</small>` : ''}</span></label>`).join('')}</div>` : ''}
      <div id="mcSum" class="mc-sum"></div>`;
    box.prepend(div);
    if (window.MCPreorder) MCPreorder.mount(div);
    zone = zones.length ? '' : 'delivery';
    $('mcZone').onchange = e => { zone = e.target.value; $('mcZoneHint').textContent = zone === 'pickup' && biz.pickup_address ? '📍 ' + biz.pickup_address : ''; const addr = $('address'); if (addr) addr.closest('label').style.display = zone === 'pickup' ? 'none' : ''; totals(); };
    $('mcCodeBtn').onclick = applyCode; $('mcCode').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); applyCode(); } };
    div.addEventListener('change', e => { if (e.target.name === 'mcPay') pay = e.target.value; if (e.target.name === 'mcChan') { chan = e.target.value; setSendLabel(); } });
    const chs = channels(); chan = chs[0];
    if (chs.length > 1) $('mcSum').insertAdjacentHTML('beforebegin', `<div class="mc-pay mc-chan"><b>${t('Send my order by')}</b>${chs.map((c, i) => `<label class="mc-pay-opt"><input type="radio" name="mcChan" value="${c}" ${i ? '' : 'checked'}> <span>${esc(chLabel(c))}</span></label>`).join('')}</div>`);
    setSendLabel();
    totals();
  }
  async function applyCode() {
    const code = $('mcCode').value.trim().toUpperCase(); if (!code) { disc = null; $('mcCodeMsg').textContent = ''; totals(); return; }
    $('mcCodeMsg').textContent = '…';
    const r = await MC.sb.rpc('mc_saas_check_discount', { p_business_id: S().biz.id, p_code: code, p_subtotal: subtotal() });
    const j = r.data || {};
    if (r.error || !j.ok) { disc = null; $('mcCodeMsg').textContent = '⚠️ ' + (j.message || (r.error && r.error.message) || 'Not valid'); }
    else { disc = j; $('mcCodeMsg').textContent = '✓ ' + j.code + (j.kind === 'percent' ? ' −' + Number(j.value) + '%' : j.kind === 'amount' ? ' −' + S().fmt(j.value) : ' · ' + t('Delivery fee') + ': ' + t('Free')); }
    totals();
  }
  function totals() {
    const sum = $('mcSum'); if (!sum || !S()) return;
    const c = calc(), f = S().fmt;
    sum.innerHTML = `<div><span>${t('Subtotal')}</span><b>${f(c.sub)}</b></div>${zone && zone !== 'pickup' && zone !== 'delivery' ? `<div><span>${t('Delivery fee')}</span><b>${c.fee ? f(c.fee) : t('Free')}</b></div>` : ''}${c.d ? `<div class="mc-sum-d"><span>${t('Discount')}</span><b>−${f(c.d)}</b></div>` : ''}${window.MCPreorder ? MCPreorder.summaryRows(c.total) : ''}`;
    if (window.MCPreorder) MCPreorder.refresh();
    const tot = $('cartTotal'); if (tot) tot.textContent = f(c.total) + ((S().cart || []).some(x => x.quote) ? (lang === 'ar' ? ' + أسعار للتأكيد' : ' + prices to confirm') : '');
  }
  // called by index.html when the customer presses Send (must stay synchronous)
  function orderExtras() {
    if ($('mcZone') && !zone) { $('mcZone').focus(); return { error: t('Please choose your delivery area.') }; }
    const c = calc(), id = uuid(), token = uuid(), biz = S().biz;
    const pre = window.MCPreorder ? MCPreorder.extras(c.total) : { payload: {} };
    if (pre.error) return { error: pre.error };
    const pm = payMethods().find(x => x[0] === pay) || ['cash', t('Cash on delivery'), ''];
    ev('checkout');
    const inv = new URL('invoice.html', location.href); inv.search = ''; inv.hash = ''; inv.searchParams.set('order', id); inv.searchParams.set('t', token);
    return { invoiceUrl: inv.href, payload: { id, public_token: token, delivery_zone_id: c.z ? c.z.id : null, discount_code: disc ? disc.code : null, payment_method: zone === 'pickup' ? pm[0] + ' · pickup' : pm[0], language: lang, ...pre.payload },
      total: c.total, trackUrl: inv.href, pay: pm, calc: c, pre };
  }
  function waLines(x, saved) {
    if (!x || !x.calc) return [];
    const f = S().fmt, c = x.calc, ar = lang === 'ar', out = [''];
    if (zone === 'pickup') out.push(ar ? 'استلام من المحل' : 'Pickup from the store');
    else if (c.z) out.push((ar ? 'التوصيل: ' : 'Delivery: ') + c.z.name + ' — ' + (c.fee ? f(c.fee) : (ar ? 'مجاني' : 'free')));
    if (c.d) out.push((ar ? 'الخصم' : 'Discount') + ' (' + disc.code + '): −' + f(c.d));
    else if (disc && disc.kind === 'free_delivery') out.push((ar ? 'رمز الخصم: ' : 'Discount code: ') + disc.code);
    out.push((ar ? 'الدفع: ' : 'Payment: ') + x.pay[1] + (x.pay[2] ? ' — ' + x.pay[2] : ''));
    if (window.MCPreorder) out.push(...MCPreorder.waLines(x.pre));
    return out;
  }
  function done(x, saved) {
    if (!x) return;
    if (saved) {
      ev('order');
      const link = (S().biz.pay_methods || {}).link;
      const st = $('orderStatus'), box = st && st.querySelector('.mc-success');
      if (box) box.insertAdjacentHTML('beforeend', `<div class="mc-after">${x.pay[0] === 'card' && link ? `<a class="mc-paylink" target="_blank" rel="noopener" href="${esc(link)}">💳 ${t('Pay online now')}</a>` : ''}<a class="mc-tracklink" href="${esc(x.trackUrl)}">📦 ${t('Track my order')}</a></div>`);
    }
    disc = null; if ($('mcCode')) { $('mcCode').value = ''; $('mcCodeMsg').textContent = ''; }
  }

  /* ---------- order tracking ---------- */
  let trackTimer = null;
  function dlTrack(o) {
    const d = o && o.delivery; if (!d || !d.status || ['none', 'cancelled'].includes(d.status)) return '';
    const map = d.lat != null ? `https://www.google.com/maps?q=${d.lat},${d.lng}` : '';
    return `<div class="po-track mc-dl">🚚 <b>${t('Delivery by')}:</b> ${esc(d.company || '')}${d.driver ? `<br>🧑‍✈️ <b>${t('Your driver')}:</b> ${esc(d.driver)}` : ''}${map ? `<br>📍 <b>${t('Driver location')}</b> · ${t('updated')} ${new Date(d.loc_at).toLocaleTimeString(lang === 'ar' ? 'ar-LB' : undefined, { hour: '2-digit', minute: '2-digit' })}<iframe title="map" loading="lazy" style="width:100%;height:230px;border:0;border-radius:12px;margin-top:8px" src="https://www.openstreetmap.org/export/embed.html?bbox=${d.lng - 0.012},${d.lat - 0.008},${d.lng + 0.012},${d.lat + 0.008}&marker=${d.lat},${d.lng}"></iframe><a class="mc-tracklink" target="_blank" rel="noopener" href="${map}">${t('Open the map')}</a>` : ''}${d.received_by ? `<br>✅ ${t('Received by')}: ${esc(d.received_by)}` : ''}</div>`;
  }
  async function showTrack(id, token) {
    { const u = new URL('invoice.html', location.href); u.search = ''; u.hash = ''; u.searchParams.set('order', id); u.searchParams.set('t', token); u.searchParams.set('lang', lang === 'ar' ? 'ar' : 'en'); location.replace(u.href); return; }
    clearTimeout(trackTimer);
    trackTimer = setTimeout(() => { const el = $('mcPdp'); if (el && !el.hidden && new URLSearchParams(location.search).get('order') === id && !document.hidden) showTrack(id, token); }, 30000);
    const el = ensurePdp(); el.hidden = false; document.body.classList.add('mc-noscroll'); if (!el.querySelector('.mc-track')) el.innerHTML = '<p class="empty">…</p>';
    const r = await MC.sb.rpc('mc_saas_track_order', { p_order_id: id, p_token: token });
    const o = r.data, f = S().fmt, home = (() => { const u = new URL(location.href); u.search = ''; u.searchParams.set('shop', S().biz.slug); return u.href; })();
    if (!o) { el.innerHTML = `<div class="mc-track"><p>${t('Order not found. Check the link you received.')}</p><a class="mc-tracklink" href="${esc(home)}">${t('Back to the catalogue')}</a></div>`; return; }
    const i = STATUS.indexOf(o.status), cancelled = o.status === 'cancelled';
    el.innerHTML = `<div class="mc-track"><div class="mc-track-biz">${S().biz.logo_url ? `<img src="${esc(S().biz.logo_url)}" alt="">` : ''}<b>${esc(S().biz.company_name)}</b></div><h2>${t('Order status')} · #${esc(o.order_number || '')}</h2>
      ${cancelled ? `<div class="mc-pdp-out">${t('Cancelled')}</div>` : `<ol class="mc-steps">${STATUS.map((s, k) => `<li class="${k < i ? 'done' : k === i ? 'now' : ''}">${t(STATUS_LABEL[s])}</li>`).join('')}</ol>`}${window.MCPreorder ? MCPreorder.trackHtml(o) : ''}${dlTrack(o)}
      <div class="mc-track-items">${(o.items || []).map(x => `<div><span>${esc(x.quantity)} × ${esc(x.name)} <small>${esc(x.unit || '')}${x.options ? ' · ' + esc(x.options) : ''}</small></span><b>${x.line_total != null ? f(x.line_total) : t('Price on request')}</b></div>`).join('')}</div>
      <div class="mc-sum"><div><span>${t('Subtotal')}</span><b>${f(o.subtotal)}</b></div>${Number(o.delivery_fee) ? `<div><span>${t('Delivery fee')}${o.delivery_zone ? ' · ' + esc(o.delivery_zone) : ''}</span><b>${f(o.delivery_fee)}</b></div>` : ''}${Number(o.discount_amount) ? `<div class="mc-sum-d"><span>${t('Discount')}</span><b>−${f(o.discount_amount)}</b></div>` : ''}<div class="mc-sum-t"><span>${t('Total:')}</span><b>${f(o.total)}</b></div></div>
      <small class="desc">${new Date(o.created_at).toLocaleString(lang === 'ar' ? 'ar-LB' : undefined)}</small>
      <a class="mc-tracklink" href="${esc(home)}">${t('Back to the catalogue')}</a></div>`;
  }

  /* ---------- wiring ---------- */
  window.addEventListener('popstate', e => {
    const st = e.state || {};
    if (st.mcOverlay === 'pdp' && st.pid) open(st.pid, false); else if ($('mcPdp') && !$('mcPdp').hidden && !new URLSearchParams(location.search).get('order')) closePdp();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('mcPdp') && !$('mcPdp').hidden && !(history.state && history.state.mcOverlay === 'pdp')) closePdp(); });
  document.addEventListener('mc:ready', async () => {
    if (ready) return; ready = true;
    const biz = S().biz;
    session = store.get('mc-sid') || (Math.random().toString(36).slice(2) + Date.now().toString(36)); store.set('mc-sid', session);
    langButton(biz); startTranslator();
    if (lang === 'ar' && biz.description_ar) { meta('name', 'description', biz.description_ar.slice(0, 160)); const sub = $('subtitle'); if (sub && biz.description) sub.textContent = biz.description_ar; }
    ev('visit', null, visitRef());
    let st; $('search') && $('search').addEventListener('input', () => { clearTimeout(st); st = setTimeout(() => { const q = $('search').value.trim(); if (q.length > 1) ev('search', null, q.slice(0, 60)); }, 1500); });
    try { const r = await MC.sb.from('mc_saas_delivery_zones').select('id,name,name_ar,fee,free_over,min_order,eta,sort_order').eq('business_id', biz.id).eq('is_active', true).order('sort_order').order('name'); zones = r.data || []; } catch (_) { zones = []; }
    buildCheckout(); translate($('cartModal')); document.dispatchEvent(new CustomEvent('mc:zones', { detail: zones }));
    const q = new URLSearchParams(location.search);
    if (q.get('order') && q.get('t')) showTrack(q.get('order'), q.get('t'));
    else if (q.get('p')) { history.replaceState({ mcView: 'home' }, '', (() => { const u = new URL(location.href); u.searchParams.delete('p'); return u.href; })()); open(q.get('p'), true); }
  });
  window.MCShopPlus = { get zones() { return zones; }, localize, open, needsOptions, ev, totals, orderExtras, waLines, done, t, channel, channels, setSendLabel, get lang() { return lang; } };
})();
