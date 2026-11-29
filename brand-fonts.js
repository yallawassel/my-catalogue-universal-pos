/* Raffi — brand name fonts (v1).
   The shop picks a font for its name at the top of the catalogue. Fonts come from Google Fonts and are
   loaded only when used. Arabic-capable fonts first; Latin-only fonts fall back to Cairo for Arabic letters. */
(function () {
  'use strict';
  const F = [
    { k: 'cairo', n: 'Cairo', w: 800, ar: true },
    { k: 'tajawal', n: 'Tajawal', w: 800, ar: true },
    { k: 'almarai', n: 'Almarai', w: 800, ar: true },
    { k: 'el-messiri', n: 'El Messiri', w: 700, ar: true },
    { k: 'reem-kufi', n: 'Reem Kufi', w: 700, ar: true },
    { k: 'lalezar', n: 'Lalezar', w: 400, ar: true },
    { k: 'changa', n: 'Changa', w: 800, ar: true },
    { k: 'amiri', n: 'Amiri', w: 700, ar: true },
    { k: 'aref-ruqaa', n: 'Aref Ruqaa', w: 700, ar: true },
    { k: 'marhey', n: 'Marhey', w: 700, ar: true },
    { k: 'montserrat', n: 'Montserrat', w: 800 },
    { k: 'poppins', n: 'Poppins', w: 700 },
    { k: 'playfair', n: 'Playfair Display', w: 800 },
    { k: 'oswald', n: 'Oswald', w: 700 },
    { k: 'bebas', n: 'Bebas Neue', w: 400 },
    { k: 'lobster', n: 'Lobster', w: 400 },
    { k: 'pacifico', n: 'Pacifico', w: 400 },
    { k: 'dancing', n: 'Dancing Script', w: 700 },
    { k: 'great-vibes', n: 'Great Vibes', w: 400 },
    { k: 'righteous', n: 'Righteous', w: 400 }
  ];
  const byKey = Object.fromEntries(F.map(f => [f.k, f]));
  const loaded = new Set();
  function load(f) {
    if (!f || loaded.has(f.k)) return; loaded.add(f.k);
    const fam = f.n.replace(/ /g, '+') + (f.w !== 400 ? ':wght@' + f.w : '');
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + fam + (f.ar ? '' : '&family=Cairo:wght@800') + '&display=swap';
    document.head.appendChild(l);
  }
  function stack(f) { return `"${f.n}"${f.ar ? '' : ',"Cairo"'},system-ui,sans-serif`; }
  /* apply(el, key): style the element with the font (or reset to the theme font) */
  function apply(el, key) {
    if (!el) return;
    const f = byKey[key];
    if (!f) { el.style.fontFamily = ''; el.style.fontWeight = ''; el.style.letterSpacing = ''; return; }
    load(f); el.style.fontFamily = stack(f); el.style.fontWeight = String(f.w);
    el.style.letterSpacing = f.k === 'bebas' ? '1.5px' : '';
  }
  /* Whole-catalogue styling: the header name and every banner/hero title that shows the shop name.
     biz: { company_name, brand_font, brand_case ('as'|'upper'|'title'), hero_title } */
  let cfg = null, mo = null;
  const CASE = { as: 'none', upper: 'uppercase', title: 'capitalize' };
  function css() {
    let st = document.getElementById('mcBrandCss'); if (!st) { st = document.createElement('style'); st.id = 'mcBrandCss'; document.head.appendChild(st); }
    const f = byKey[cfg.brand_font], tt = CASE[cfg.brand_case];
    let r = '';
    if (f) r += `.mc-brandname{font-family:${stack(f)}!important;font-weight:${f.w}!important;letter-spacing:${f.k === 'bebas' ? '1.5px' : 'normal'}!important}`;
    if (tt) r += `.mc-brandname{text-transform:${tt}!important}`;
    r += '#company.mc-brandname{max-width:100%;line-height:1.1}';
    st.textContent = r;
  }
  function fit(el, min) {
    if (!el || !el.isConnected) return;
    el.style.fontSize = '';
    const box = el.parentElement; if (!box) return;
    let size = parseFloat(getComputedStyle(el).fontSize) || 24, guard = 40;
    const room = () => (el.id === 'company' ? box.clientWidth : el.clientWidth || box.clientWidth);
    while (el.scrollWidth > room() + 1 && size > min && guard--) { size -= 2; el.style.fontSize = size + 'px'; }
  }
  function mark() {
    if (!cfg) return;
    const name = String(cfg.company_name || '').trim();
    const c = document.getElementById('company');
    if (c && !c.classList.contains('mc-brandname')) {
      c.classList.add('mc-brandname');
      const brand = c.closest('.brand'); if (brand) { brand.style.minWidth = '0'; brand.style.flex = '1 1 auto'; }
      if (c.parentElement) c.parentElement.style.minWidth = '0';
    }
    document.querySelectorAll('[class*="-hero"] h2, .L-in h2, .hero h2, .hero h1').forEach(h => {
      if (h.dataset.mcBrand) return;
      if (h.textContent.trim() !== name) return;
      h.dataset.mcBrand = '1'; h.classList.add('mc-brandname');
      if (cfg.hero_title) h.textContent = cfg.hero_title;
      h.style.overflowWrap = 'anywhere';
    });
    const fitName = el => { if (!el) return; el.style.whiteSpace = 'nowrap'; fit(el, 20); if (el.scrollWidth > el.parentElement.clientWidth + 1) { el.style.whiteSpace = 'normal'; el.style.wordBreak = 'normal'; el.style.overflowWrap = 'normal'; let size = parseFloat(el.style.fontSize) || 20, g = 20; while (el.scrollWidth > el.parentElement.clientWidth + 1 && size > 14 && g--) { size -= 1; el.style.fontSize = size + 'px'; } } };
    const refit = () => { fitName(document.getElementById('company')); document.querySelectorAll('.mc-brandname[data-mc-brand]').forEach(h => { if (!/\s/.test(h.textContent.trim())) fit(h, 18); }); };
    refit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
  }
  function style(biz) {
    cfg = { company_name: biz && biz.company_name, brand_font: biz && biz.brand_font, brand_case: biz && biz.brand_case, hero_title: biz && biz.hero_title };
    const f = byKey[cfg.brand_font]; if (f) load(f);
    css(); mark();
    if (!mo) { let t = 0; mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(mark, 120); }); mo.observe(document.body, { childList: true, subtree: true }); addEventListener('resize', () => { clearTimeout(t); t = setTimeout(mark, 200); }); }
  }
  window.MCBrandFonts = { list: F, apply, load, stack, style, get: k => byKey[k] || null };
})();
