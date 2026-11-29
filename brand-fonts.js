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
  window.MCBrandFonts = { list: F, apply, load, stack, get: k => byKey[k] || null };
})();
