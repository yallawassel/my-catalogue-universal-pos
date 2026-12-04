// Builds s/<slug>/index.html for every published catalogue, so a shared link
// (myraffi.com/s/<slug>/) shows the shop's name, description and logo on
// WhatsApp, Facebook, Instagram, Telegram… — crawlers do not run JavaScript.
// Also builds the shop's installable-app files: s/<slug>/manifest.webmanifest plus PNG icons
// (icon-192, icon-512, maskable-512, apple-touch-icon) made from the logo on a white square,
// so Android installs a real app and iPhone gets a clean home-screen icon. Needs `sharp`.
// Uses only the public (publishable) key and public columns. Run by .github/workflows/share-pages.yml.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const URL_ = 'https://mkodburhxdrvfacytovb.supabase.co';
const KEY = 'sb_publishable_FEJP96SGoEETQs_gaWjiqg_5LaRjyPw';
const SITE = 'https://myraffi.com/';
const OUT = path.resolve(process.argv[2] || 's');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const okSlug = (s) => /^[a-z0-9][a-z0-9-]{0,79}$/.test(s || '');

async function get(q) {
  const r = await fetch(`${URL_}/rest/v1/${q}`, { headers: { apikey: KEY, authorization: `Bearer ${KEY}` } });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}

export function page(b, cover) {
  const name = b.company_name || 'Catalogue';
  const desc = (b.description || b.description_ar || `${name} — شوف كل منتجاتنا واطلب أونلاين · See all our products and order online`).replace(/\s+/g, ' ').slice(0, 200);
  const img = b.logo_url || cover || SITE + 'icon-512.png';
  const target = `${SITE}index.html?shop=${encodeURIComponent(b.slug)}`;
  const color = /^#[0-9a-f]{6}$/i.test(b.primary_color || '') ? b.primary_color : '#0f766e';
  return `<!doctype html>
<html lang="${b.default_language === 'ar' ? 'ar' : 'en'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(name)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(target)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(name)}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(SITE + 's/' + b.slug + '/')}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="${esc(color)}">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
<script>location.replace(${JSON.stringify(target)}+(location.search?'&'+location.search.slice(1):'')+location.hash)</script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,Arial,sans-serif;background:${esc(color)};color:#fff;text-align:center}a{color:#fde68a}</style>
</head><body><p>${esc(name)}<br><a href="${esc(target)}">Open the catalogue · افتح الكتالوج</a></p></body></html>
`;
}

export function manifest(b, ver) {
  const name = String(b.company_name || 'Catalogue').trim();
  const color = /^#[0-9a-f]{6}$/i.test(b.primary_color || '') ? b.primary_color : '#0f766e';
  const start = `../../index.html?shop=${encodeURIComponent(b.slug)}`;
  const icon = (src, size, purpose) => ({ src: `${src}?v=${ver}`, sizes: `${size}x${size}`, type: 'image/png', purpose });
  return {
    id: start,
    name,
    short_name: name.length > 24 ? name.slice(0, 24).trim() : name,
    description: `${name} — catalogue & orders`,
    lang: b.default_language === 'ar' ? 'ar' : 'en',
    dir: 'auto',
    start_url: start,
    scope: '../../index.html', // catalogue only — keeps it separate from the admin / POS apps
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: color,
    icons: [icon('icon-192.png', 192, 'any'), icon('icon-512.png', 512, 'any'), icon('maskable-512.png', 512, 'maskable')],
  };
}

let sharp = null;
async function loadSharp() {
  if (sharp !== null) return sharp;
  try { sharp = (await import('sharp')).default; } catch { sharp = false; console.warn('sharp not installed — shop icons skipped'); }
  return sharp;
}
// Logo centred on a white square (transparent logos would turn black on iPhone).
export async function icons(dir, src) {
  const S = await loadSharp(); if (!S) return false;
  let input;
  if (src) { try { const r = await fetch(src); if (r.ok) input = Buffer.from(await r.arrayBuffer()); } catch { /* fall back */ } }
  if (!input) input = fs.readFileSync(new URL('../icon-512.png', import.meta.url));
  const make = async (size, pad, file) => {
    const inner = Math.round(size * (1 - pad * 2));
    const logo = await S(input).flatten({ background: '#ffffff' }).resize(inner, inner, { fit: 'contain', background: '#ffffff' }).png().toBuffer();
    const sq = await S({ create: { width: size, height: size, channels: 3, background: '#ffffff' } }).composite([{ input: logo, gravity: 'centre' }]).png().toBuffer();
    await S(sq).flatten({ background: '#ffffff' }).removeAlpha().png({ compressionLevel: 9 }).toFile(path.join(dir, file));
  };
  await make(192, 0.06, 'icon-192.png');
  await make(512, 0.06, 'icon-512.png');
  await make(512, 0.16, 'maskable-512.png');
  await make(180, 0.08, 'apple-touch-icon.png');
  return true;
}

async function main() {
  const shops = await get('mc_saas_businesses?select=id,slug,previous_slugs,company_name,description,description_ar,logo_url,primary_color,default_language&is_published=eq.true&order=slug&limit=5000');
  fs.mkdirSync(OUT, { recursive: true });
  const keep = new Set(shops.filter((b) => okSlug(b.slug)).map((b) => b.slug));
  // old links of renamed shops keep working: s/<old>/ forwards to the new link
  const moved = new Map();
  for (const b of shops) for (const o of (Array.isArray(b.previous_slugs) ? b.previous_slugs : [])) if (okSlug(o) && !keep.has(o)) moved.set(o, b.slug);
  for (const o of moved.keys()) keep.add(o);
  for (const d of fs.readdirSync(OUT)) if (fs.statSync(path.join(OUT, d)).isDirectory() && !keep.has(d)) fs.rmSync(path.join(OUT, d), { recursive: true, force: true });
  let n = 0;
  for (const b of shops) {
    if (!okSlug(b.slug)) continue;
    let cover = null;
    if (!b.logo_url) {
      try { const p = await get(`mc_saas_products?select=image&business_id=eq.${b.id}&is_active=eq.true&image=not.is.null&image=neq.&order=sort_order.asc,id.asc&limit=1`); cover = p[0]?.image || null; } catch { /* no cover */ }
    }
    const dir = path.join(OUT, b.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page(b, cover));
    // App icons: rebuilt only when the logo (or fallback picture) changes.
    const src = b.logo_url || cover || '';
    const ver = crypto.createHash('sha1').update(src || 'raffi').digest('hex').slice(0, 10);
    const stamp = path.join(dir, '.icons');
    const have = fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === ver && fs.existsSync(path.join(dir, 'icon-512.png'));
    if (have || await icons(dir, src)) {
      if (!have) fs.writeFileSync(stamp, ver);
      fs.writeFileSync(path.join(dir, 'manifest.webmanifest'), JSON.stringify(manifest(b, ver), null, 2) + '\n');
    }
    n++;
  }
  for (const [o, to] of moved) {
    const url = `${SITE}s/${to}/`, dir = path.join(OUT, o);
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${url}"><link rel="canonical" href="${url}"><script>location.replace(${JSON.stringify(url)}+location.search+location.hash)</script><a href="${url}">${url}</a>\n`);
  }
  fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html><meta http-equiv="refresh" content="0;url=${SITE}"><a href="${SITE}">Raffi</a>\n`);
  console.log(`share pages: ${n}`);
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
