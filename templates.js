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
  function apply(key, color, doc, bg) {
    doc = doc || document;
    const t = get(key), body = doc.body;
    keys.forEach(k => body.classList.remove('template-' + k));
    body.classList.add('template-' + t.key);
    body.classList.toggle('tpl-pack', pack.has(t.key));
    if (color && /^#[0-9a-f]{6}$/i.test(color)) doc.documentElement.style.setProperty('--brand', color);
    applyBg(bg, doc);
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
  window.MCTemplates = { list, keys, get, apply, palette, groups: { all: 'All', food: 'Food & sweets', grocery: 'Grocery & markets', retail: 'Small stores', wholesale: 'Wholesale', fashion: 'Fashion, luxury & beauty', tech: 'Tech', general: 'General' } };
})();
