/* Raffi admin — 📦 Stock by colour / size (product variants).
   Builds a table from the product's "Pick one" options (e.g. Colour × Size). Each row has its own
   stock (blank = not counted), barcode and photo. Orders take stock from the chosen row and give it
   back when cancelled. Saved separately with "Save stock table" (the product must be saved first). */
(() => {
  const $ = id => document.getElementById(id);
  const A = () => window.MCAdmin || {};
  const sb = () => window.MC && MC.sb;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  if (!$('pDescription')) return;

  const css = document.createElement('style');
  css.textContent = `.vr-box{margin:14px 0;border-radius:18px;padding:14px;background:#f8fafc;border:1.5px solid #cbd5e1}
.vr-box h3{margin:0 0 4px;font-size:17px}.vr-box .hint{margin:0 0 10px}
.vr-tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.vr-table{width:100%;border-collapse:separate;border-spacing:0 6px}
.vr-table th{font-size:12px;text-align:start;color:#475569;padding:0 6px}
.vr-table td{padding:0 4px;vertical-align:middle}
.vr-table td:first-child{font-weight:800;white-space:nowrap}
.vr-table input{width:100%;min-width:0;padding:8px;border-radius:10px;border:1px solid #cbd5e1;font:inherit}
.vr-table input[data-vr=stock]{max-width:90px}
.vr-ph{display:flex;gap:4px;flex-wrap:wrap}.vr-ph button{width:34px;height:34px;padding:0;border-radius:8px;border:2px solid transparent;background:#fff center/cover;cursor:pointer}
.vr-ph button.on{border-color:var(--brand,#0f766e)}.vr-ph button.none{background:#fff;font-size:11px;color:#64748b;border:1px dashed #cbd5e1}
.vr-out td:first-child{color:#b3261e}
.vr-msg{font-size:13px;font-weight:700;min-height:18px;margin-top:6px}
.vr-sum{font-size:13px;color:#334155;margin:4px 0 0}
@media(max-width:640px){.vr-table thead{display:none}.vr-table tr{display:grid;grid-template-columns:1fr 90px;gap:6px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:8px;margin-bottom:8px}.vr-table td{padding:0}.vr-table td.vr-c-ph{grid-column:1/-1}.vr-table td.vr-c-bc{grid-column:1/-1}}`;
  document.head.appendChild(css);

  const box = document.createElement('div'); box.id = 'vrBox'; box.className = 'vr-box';
  box.innerHTML = `<h3>📦 Stock by colour / size</h3>
    <p class="hint">Give each colour / size its own stock, barcode and photo. Customers can't order a sold-out one, and choosing a colour shows its photo. Leave stock empty for “not counted”.</p>
    <div class="vr-tools"><button type="button" class="btn" id="vrBuild">↻ Build the table from my options</button><button type="button" class="btn primary" id="vrSave">💾 Save stock table</button></div>
    <div id="vrBody"></div><div class="vr-msg" id="vrMsg"></div>`;
  const anchor = $('pxBox') || $('pDescription');
  anchor.insertAdjacentElement('afterend', box);

  let rows = [], loadedFor = null;
  const msg = (t, bad) => { $('vrMsg').textContent = t; $('vrMsg').style.color = bad ? '#b3261e' : ''; };

  // "Pick one" options from the form (Colour, Size…). Max 2 are combined.
  function choiceOptions() {
    return [...document.querySelectorAll('#pxOpts .px-opt')].map(r => ({
      type: (r.querySelector('[data-opt-type]') || {}).value || 'choice',
      name: r.querySelector('[data-opt-name]').value.trim(),
      values: [...new Set(r.querySelector('[data-opt-values]').value.split(/[,،]/).map(s => s.trim()).filter(Boolean))]
    })).filter(o => o.type === 'choice' && o.name && o.values.length).slice(0, 2);
  }
  function photos() {
    const list = [];
    const id = $('productId').value, p = id && (A().products || []).find(x => x.id === id);
    if (p && p.image) list.push(p.image);
    document.querySelectorAll('#pxPhotos img').forEach(i => { if (i.src && !list.includes(i.src)) list.push(i.src); });
    return list;
  }
  function draw() {
    if (!rows.length) { $('vrBody').innerHTML = '<p class="hint">Add a “Pick one” option above (e.g. <b>Colour</b>: Black, Blue — and <b>Size</b>: S, M, L), then press <b>Build the table</b>.</p>'; return; }
    const ph = photos(), total = rows.reduce((s, r) => s + (Number.isFinite(r.stock) ? r.stock : 0), 0), counted = rows.some(r => Number.isFinite(r.stock));
    $('vrBody').innerHTML = `<table class="vr-table"><thead><tr><th>Option</th><th>Stock</th><th>Barcode</th><th>Photo</th></tr></thead><tbody>${rows.map((r, i) => `
      <tr class="${Number.isFinite(r.stock) && r.stock <= 0 ? 'vr-out' : ''}"><td>${esc(r.label)}</td>
      <td><input data-vr="stock" data-i="${i}" type="number" inputmode="numeric" step="1" value="${Number.isFinite(r.stock) ? r.stock : ''}" placeholder="—"></td>
      <td class="vr-c-bc"><input data-vr="barcode" data-i="${i}" value="${esc(r.barcode || '')}" placeholder="optional"></td>
      <td class="vr-c-ph"><div class="vr-ph"><button type="button" class="none ${r.image ? '' : 'on'}" data-vr-ph="${i}" data-u="">—</button>${ph.map(u => `<button type="button" class="${r.image === u ? 'on' : ''}" data-vr-ph="${i}" data-u="${esc(u)}" style="background-image:url('${esc(u)}')" title="Use this photo"></button>`).join('')}</div></td></tr>`).join('')}</tbody></table>
      ${counted ? `<p class="vr-sum">Total in stock: <b>${total}</b></p>` : ''}`;
  }
  function build() {
    const opts = choiceOptions();
    if (!opts.length) { rows = []; draw(); msg('Add a “Pick one” option first (Colour, Size…).', true); return; }
    let combos = [{}];
    opts.forEach(o => { combos = combos.flatMap(c => o.values.map(v => ({ ...c, [o.name]: v }))); });
    combos = combos.slice(0, 80);
    const old = new Map(rows.map(r => [r.label, r]));
    rows = combos.map((attrs, k) => { const label = Object.values(attrs).join(' / '); const o = old.get(label); return { id: o && o.id, label, attrs, stock: o ? o.stock : NaN, barcode: o ? o.barcode : '', image: o ? o.image : '', sort: k }; });
    draw(); msg(`${rows.length} row(s). Type the stock, then press Save stock table.`);
  }
  async function load() {
    const id = $('productId').value; loadedFor = id || null; rows = [];
    if (!id || !sb()) { draw(); return; }
    const r = await sb().from('mc_saas_product_variants').select('id,label,attrs,stock,barcode,image,sort').eq('product_id', id).eq('is_active', true).order('sort');
    if (loadedFor !== id) return;
    rows = (r.data || []).map(v => ({ id: v.id, label: v.label, attrs: v.attrs || {}, stock: v.stock == null ? NaN : v.stock, barcode: v.barcode || '', image: v.image || '', sort: v.sort }));
    draw(); msg('');
  }
  async function save() {
    const id = $('productId').value, b = A().biz;
    if (!id || !b) { msg('Save the product first, then save its stock table.', true); return; }
    $('vrSave').disabled = true; msg('Saving…');
    try {
      const keep = rows.map((r, k) => ({ business_id: b.id, product_id: id, label: r.label, attrs: r.attrs, stock: Number.isFinite(r.stock) ? Math.round(r.stock) : null, barcode: (r.barcode || '').trim() || null, image: r.image || null, sort: k, is_active: true, updated_at: new Date().toISOString() }));
      if (keep.length) { const u = await sb().from('mc_saas_product_variants').upsert(keep, { onConflict: 'product_id,label' }); if (u.error) throw u.error; }
      const labels = keep.map(k => k.label);
      let del = sb().from('mc_saas_product_variants').delete().eq('product_id', id);
      if (labels.length) del = del.not('label', 'in', '(' + labels.map(l => '"' + l.replace(/"/g, '\\"') + '"').join(',') + ')');
      const d = await del; if (d.error) throw d.error;
      await load();
      msg(keep.length ? '✅ Stock table saved. Customers see it on the catalogue now.' : '✅ Stock table removed.');
    } catch (e) { msg('⚠️ ' + (e.message || e), true); }
    $('vrSave').disabled = false;
  }

  $('vrBuild').addEventListener('click', build);
  $('vrSave').addEventListener('click', save);
  $('vrBody').addEventListener('input', e => {
    const el = e.target.closest('[data-vr]'); if (!el) return; const r = rows[Number(el.dataset.i)]; if (!r) return;
    if (el.dataset.vr === 'stock') r.stock = el.value === '' ? NaN : Number(el.value); else r.barcode = el.value;
    el.closest('tr').classList.toggle('vr-out', Number.isFinite(r.stock) && r.stock <= 0);
  });
  $('vrBody').addEventListener('click', e => {
    const b = e.target.closest('[data-vr-ph]'); if (!b) return; const r = rows[Number(b.dataset.vrPh)]; if (!r) return;
    r.image = b.dataset.u || ''; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  });

  // reload when another product is opened
  const pid = $('productId'), native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  const prev = Object.getOwnPropertyDescriptor(pid, 'value');
  Object.defineProperty(pid, 'value', { configurable: true, get() { return prev ? prev.get.call(pid) : native.get.call(pid); },
    set(v) { (prev ? prev.set : native.set).call(pid, v); setTimeout(load, 60); } });
  draw();
})();
