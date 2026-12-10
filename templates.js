/* My Catalogue — catalogue design templates (shared by the storefront and the admin). v11 */
(function () {
  const F = 'https://fonts.googleapis.com/css2?family=';
  const list = [
    // Industry templates (v11)
    { key: 'chocolate', name: 'Chocolate & Sweets', group: 'food', icon: '🍫', color: '#6b3e26', desc: 'Warm cocoa tones, elegant serif titles. For chocolatiers, sweets and gift boxes.', font: 'Playfair+Display:wght@600;700;800&family=Inter:wght@400;600;800', sw: ['#f6efe6', '#3b2418', '#fffaf3'] },
    { key: 'luxury', name: 'Luxury', group: 'fashion', icon: '💎', color: '#c9a45c', desc: 'Black and gold, thin lines, big photos. For jewellery, perfume, watches and premium goods.', font: 'Cormorant+Garamond:wght@500;600;700&family=Jost:wght@400;500;600', sw: ['#0e0e0e', '#0e0e0e', '#171717'] },
    { key: 'boutique', name: 'Small Store / Boutique', group: 'retail', icon: '🛍️', color: '#b5656b', desc: 'Soft, friendly and personal. For gift shops, home décor and small local stores.', font: 'DM+Serif+Display&family=DM+Sans:wght@400;600;700', sw: ['#fbf6f2', '#fbf6f2', '#ffffff'] },
    { key: 'minimarket', name: 'Mini Market', group: 'grocery', icon: '🧺', color: '#16a34a', desc: 'Fresh and quick to browse, more products per screen. For mini markets and dekkenehs.', font: 'Nunito:wght@500;700;800;900', sw: ['#f2f7ef', '#16a34a', '#ffffff'] },
    { key: 'supermarket', name: 'Supermarket', group: 'grocery', icon: '🛒', color: '#e11d2a', desc: 'Dense grid with bold price tags, built for thousands of products. For supermarkets.', font: 'Poppins:wght@500;600;700;800', sw: ['#f4f4f4', '#e11d2a', '#ffffff'] },
    { key: 'wholesale', name: 'Wholesaler / Distributor', group: 'wholesale', icon: '📦', color: '#1f4e8c', desc: 'Clear product rows with codes, units and prices. For wholesalers, distributors and B2B.', font: 'Inter:wght@400;600;700;800', sw: ['#eef1f5', '#0f1f33', '#ffffff'] },
    { key: 'bakery', name: 'Bakery & Café', group: 'food', icon: '🥐', color: '#d9775b', desc: 'Cosy pastel cards with rounded friendly titles. For bakeries, cafés and pastry shops.', font: 'Fredoka:wght@500;600;700&family=Nunito:wght@400;600;800', sw: ['#fff7f0', '#d9775b', '#ffffff'] },
    { key: 'events', name: 'Catering & Events', group: 'food', icon: '🥂', color: '#8a6a3b', desc: 'Elegant event style: big photo, "plan my event", menus and packages priced per person. For catering, wedding and party services.', font: 'Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;600;700;800', sw: ['#faf7f2', '#1f2a24', '#ffffff'] },
    { key: 'gifts', name: 'Gifts & Handmade', group: 'retail', icon: '🎁', color: '#c2577a', desc: 'Soft and joyful: photo collage, shop by occasion, made-to-order gift cards. For handmade, decorated candles, gift boxes, florists and party favours.', font: 'Fraunces:opsz,wght@9..144,500;9..144,700&family=Nunito+Sans:wght@400;600;800', sw: ['#fff6f7', '#fff6f7', '#ffffff'] },
    { key: 'restaurant', name: 'Restaurant & Delivery', group: 'food', icon: '🍔', color: '#e4572e', desc: 'Delivery-app style menu: cover photo, menu tabs, dishes with photo and a quick + button. For restaurants, snacks, pizza, shawarma and juice bars.', font: 'Poppins:wght@500;600;700;800&family=Inter:wght@400;500;600;700', sw: ['#f6f6f6', '#e4572e', '#ffffff'] },
    { key: 'fashion', name: 'Fashion', group: 'fashion', icon: '👗', color: '#111111', desc: 'Minimal white, tall photos, no clutter. For clothes, shoes and accessories.', font: 'Jost:wght@400;500;600;700', sw: ['#ffffff', '#ffffff', '#f4f4f4'] },
    { key: 'electronics', name: 'Electronics & Tech', group: 'tech', icon: '📱', color: '#22d3ee', desc: 'Dark tech style with neon accents. For phones, accessories, computers and gaming.', font: 'Rajdhani:wght@500;600;700&family=Inter:wght@400;600;800', sw: ['#0b1220', '#0b1220', '#111a2e'] },
    { key: 'beauty', name: 'Beauty & Pharmacy', group: 'fashion', icon: '💄', color: '#c0559a', desc: 'Soft rose and lilac, clean and gentle. For cosmetics, skincare, pharmacies and salons.', font: 'Marcellus&family=Quicksand:wght@500;600;700', sw: ['#fbf5fb', '#c0559a', '#ffffff'] },
    // Original templates
    { key: 'classic', name: 'Classic', group: 'general', icon: '🧾', color: '#7c3aed', desc: 'Clean product grid that fits any business.', sw: ['#f7f6fb', '#7c3aed', '#ffffff'] },
    { key: 'shopify', name: 'Modern Store', group: 'general', icon: '🏬', color: '#111827', desc: 'Modern store grid with thin borders.', sw: ['#f7f6fb', '#111827', '#ffffff'] },
    { key: 'premium', name: 'Premium Dark', group: 'general', icon: '🌙', color: '#7c3aed', desc: 'Dark storefront with glowing cards.', sw: ['#111827', '#7c3aed', '#1f2937'] },
    { key: 'fresh', name: 'Fresh', group: 'general', icon: '🌿', color: '#059669', desc: 'Bright rounded cards.', sw: ['#ecfdf5', '#059669', '#ffffff'] },
    { key: 'editorial', name: 'Editorial', group: 'general', icon: '📰', color: '#1f2937', desc: 'Large visual product cards.', sw: ['#f7f6fb', '#1f2937', '#ffffff'] },
    { key: 'compact', name: 'Compact', group: 'general', icon: '🔢', color: '#2563eb', desc: 'More products per screen.', sw: ['#f7f6fb', '#2563eb', '#ffffff'] },
    { key: 'list', name: 'List', group: 'general', icon: '📋', color: '#0f766e', desc: 'Horizontal product rows.', sw: ['#f7f6fb', '#0f766e', '#ffffff'] },
    { key: 'showcase', name: 'Showcase', group: 'general', icon: '🖼️', color: '#db2777', desc: 'Large product images.', sw: ['#f7f6fb', '#db2777', '#ffffff'] }
  ];
  const keys = list.map(t => t.key);
  const pack = new Set(list.filter(t => t.font).map(t => t.key));
  function get(key) { return list.find(t => t.key === key) || list.find(t => t.key === 'classic'); }
  /* ---------- custom background colour: derive card, lines and text colours from it ---------- */
  const VARS = ['--t-bg', '--t-card', '--t-line', '--t-ink', '--t-muted', '--t-head-bg', '--t-head-ink'];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k));
  const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  function palette(bg) {
    const dark = lum(bg) < .3;
    return dark
      ? { '--t-bg': bg, '--t-card': mix(bg, '#ffffff', .07), '--t-line': mix(bg, '#ffffff', .16), '--t-ink': '#f7f3ec', '--t-muted': mix('#f7f3ec', bg, .42) }
      : { '--t-bg': bg, '--t-card': lum(bg) > .9 ? '#ffffff' : mix(bg, '#ffffff', .6), '--t-line': mix(bg, '#000000', .1), '--t-ink': '#1c1917', '--t-muted': mix('#1c1917', bg, .45) };
  }
  function applyBg(bg, doc) {
    const body = doc.body; VARS.forEach(v => body.style.removeProperty(v)); body.classList.remove('mc-bg');
    if (!bg || !/^#[0-9a-f]{6}$/i.test(bg)) return;
    body.classList.add('mc-bg');
    const cs = doc.defaultView.getComputedStyle(body);
    const headIsPage = cs.getPropertyValue('--t-head-bg').trim().toLowerCase() === cs.getPropertyValue('--t-bg').trim().toLowerCase();
    const p = palette(bg.toLowerCase());
    Object.entries(p).forEach(([k, v]) => body.style.setProperty(k, v));
    if (headIsPage) { body.style.setProperty('--t-head-bg', bg); body.style.setProperty('--t-head-ink', p['--t-ink']); }
  }
  const ink = h => lum(h) > .42 ? '#14110f' : '#ffffff';
  const cssHex = v => { v = String(v || '').trim().toLowerCase(); if (/^#[0-9a-f]{6}$/.test(v)) return v; if (/^#[0-9a-f]{3}$/.test(v)) return '#' + v.slice(1).split('').map(c => c + c).join(''); const m = v.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/); return m ? hex([+m[1], +m[2], +m[3]]) : ''; };
  /* readable text on the brand colour, on a plain header, and an optional button colour */
  function applyInk(doc, btn) {
    const body = doc.body, root = doc.documentElement;
    const brand = cssHex(doc.defaultView.getComputedStyle(root).getPropertyValue('--brand')) || '#173f35';
    body.style.setProperty('--t-accent-ink', ink(brand));
    body.style.removeProperty('--t-head-ink-auto');
    const head = cssHex(doc.defaultView.getComputedStyle(body).getPropertyValue('--t-head-bg'));
    if (head && (head === brand || body.classList.contains('mc-bg'))) body.style.setProperty('--t-head-ink-auto', ink(head));
    body.classList.toggle('mc-btn', !!(btn && /^#[0-9a-f]{6}$/i.test(btn)));
    if (btn && /^#[0-9a-f]{6}$/i.test(btn)) { body.style.setProperty('--t-btn', btn); body.style.setProperty('--t-btn-ink', ink(btn.toLowerCase())); }
    else { body.style.removeProperty('--t-btn'); body.style.removeProperty('--t-btn-ink'); }
  }
  function apply(key, color, doc, bg, btn) {
    doc = doc || document;
    const t = get(key), body = doc.body;
    keys.forEach(k => body.classList.remove('template-' + k));
    body.classList.add('template-' + t.key);
    body.classList.toggle('tpl-pack', pack.has(t.key));
    if (color && /^#[0-9a-f]{6}$/i.test(color)) doc.documentElement.style.setProperty('--brand', color);
    body.style.removeProperty('--t-accent-ink');
    applyBg(bg, doc);
    applyInk(doc, btn);
    if (doc.body && doc.readyState !== 'loading') watch(doc); else doc.addEventListener('DOMContentLoaded', () => watch(doc));
    if (t.font) {
      let link = doc.getElementById('mcTplFont');
      if (!link) { link = doc.createElement('link'); link.id = 'mcTplFont'; link.rel = 'stylesheet'; doc.head.appendChild(link); }
      const href = F + t.font + '&display=swap';
      if (link.href !== href) link.href = href;
    }
    window.MCTemplates.current = t.key;
    try { doc.dispatchEvent(new CustomEvent('mc:template', { detail: { key: t.key } })); } catch (_) { }
    return t;
  }
  /* ---------- contrast guard: text that ends up the same colour as what is behind it gets a readable colour ---------- */
  const parse = c => { const m = String(c).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); return m ? { c: [+m[1], +m[2], +m[3]], a: m[4] === undefined ? 1 : +m[4] } : null; };
  const L = a => { const [r, g, b] = a.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const ratio = (x, y) => { const a = L(x), b = L(y); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
  function behind(el, win) {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = win.getComputedStyle(e);
      if (cs.backgroundImage !== 'none' || e.tagName === 'IMG' || e.tagName === 'VIDEO') return null;
      if (e !== el && (cs.position === 'absolute' || cs.position === 'fixed') && !parse(cs.backgroundColor)?.a) return null;
      const p = parse(cs.backgroundColor); if (p && p.a > .85) return p.c;
      if (e.tagName === 'BODY') return p && p.a ? p.c : [255, 255, 255];
    }
    return [255, 255, 255];
  }
  let gT = 0;
  function guard(doc) {
    clearTimeout(gT);
    gT = setTimeout(() => {
      const win = doc.defaultView, root = doc.querySelector('main') || doc.body; if (!root) return;
      root.querySelectorAll('[data-mc-ink]').forEach(e => { e.style.removeProperty('color'); e.removeAttribute('data-mc-ink'); });
      const seen = new Set();
      const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() ? 1 : 3 });
      let n, k = 0;
      while ((n = walker.nextNode()) && k < 4000) {
        k++; const el = n.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
        if (el.closest('svg,[hidden],.modal:not(.show)')) continue;
        const fg = parse(win.getComputedStyle(el).color); if (!fg || fg.a < .4) continue;
        const bg = behind(el, win); if (!bg) continue;
        if (ratio(fg.c, bg) < 1.9) { el.style.setProperty('color', L(bg) > .42 ? '#1c1917' : '#f7f3ec', 'important'); el.setAttribute('data-mc-ink', ''); }
      }
    }, 250);
  }
  function watch(doc) {
    if (doc.__mcGuard) { guard(doc); return; }
    doc.__mcGuard = true; const root = doc.querySelector('main') || doc.body;
    try { new doc.defaultView.MutationObserver(m => { if (m.some(x => x.type === 'childList' && [...x.addedNodes].some(a => a.nodeType === 1 && !(a.hasAttribute && a.hasAttribute('data-mc-ink'))))) guard(doc); }).observe(root, { childList: true, subtree: true }); } catch (_) { }
    guard(doc);
  }
  window.MCTemplates = { list, keys, get, apply, palette, ink, guard, groups: { all: 'All', food: 'Food & sweets', grocery: 'Grocery & markets', retail: 'Small stores', wholesale: 'Wholesale', fashion: 'Fashion, luxury & beauty', tech: 'Tech', general: 'General' } };
})();
