/* Raffi — Category picker for the Add / edit product form.
   Dropdown of existing categories + a bold "➕ New" button.
   "New" opens a highlighted card with a name box and a live preview chip.
   #pCategory stays the single source of truth, so saving / editing / resetting
   in admin.html keeps working unchanged. */
(() => {
  const inp = document.getElementById('pCategory');
  const list = document.getElementById('categories');
  if (!inp || inp.dataset.catPicker) return;
  inp.dataset.catPicker = '1';

  const NEW = '__new__', DEF = 'Products';
  const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  const getV = () => native.get.call(inp);
  const setV = v => native.set.call(inp, v);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  /* ---------- build UI ---------- */
  const row = el('div', 'cpk-row');
  const sel = el('select'); sel.id = 'pCategorySel'; sel.setAttribute('aria-label', 'Category');
  const addBtn = el('button', 'cpk-add', '<span>＋</span> New');
  addBtn.type = 'button'; addBtn.title = 'Create a new category';
  row.append(sel, addBtn);

  const card = el('div', 'cpk-card cpk-hide');
  card.innerHTML =
    '<div class="cpk-head"><span class="cpk-ico">🗂️</span><div><b>New category</b><small>Type a name — it will appear in the list for your next products.</small></div></div>';
  const preview = el('div', 'cpk-preview');
  const actions = el('div', 'cpk-actions');
  const cancel = el('button', 'cpk-cancel', '✕ Cancel'); cancel.type = 'button';
  actions.append(cancel);

  inp.parentNode.insertBefore(row, inp);
  inp.parentNode.insertBefore(card, inp);
  card.querySelector('.cpk-head').insertAdjacentElement('afterend', inp);
  inp.insertAdjacentElement('afterend', preview);
  preview.insertAdjacentElement('afterend', actions);

  inp.removeAttribute('list');
  inp.placeholder = 'e.g. Paper cups, Pizza boxes…';
  inp.autocomplete = 'off';
  inp.classList.add('cpk-input');

  const style = el('style');
  style.textContent = `
.cpk-row{display:flex;gap:8px;align-items:stretch}
.cpk-row select{flex:1;min-width:0;margin:0}
.cpk-add{flex:none;display:inline-flex;align-items:center;gap:4px;border:0;border-radius:var(--radius-sm,12px);padding:0 16px;
  font:inherit;font-weight:700;color:#fff;background:var(--grad,linear-gradient(135deg,#0f766e,#f97316));
  box-shadow:0 6px 16px rgba(249,115,22,.28);cursor:pointer;white-space:nowrap}
.cpk-add span{font-size:1.25em;line-height:1}
.cpk-add:active{transform:scale(.96)}
.cpk-add.on{opacity:.45;box-shadow:none}
.cpk-card{margin-top:10px;padding:14px;border-radius:16px;border:2px dashed #f59e0b;
  background:var(--grad-soft,linear-gradient(135deg,#e3f7f3,#fff7e0,#fff3ea));animation:cpkIn .18s ease-out}
@keyframes cpkIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.cpk-head{display:flex;gap:10px;align-items:center;margin-bottom:10px}
.cpk-ico{font-size:1.7em;line-height:1}
.cpk-head b{display:block;color:var(--ink,#16302c)}
.cpk-head small{display:block;color:var(--muted,#627a76);font-size:.85em}
.cpk-card .cpk-input{width:100%;margin:0;background:#fff;border-color:#f59e0b}
.cpk-preview{margin-top:10px;min-height:34px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.88em;color:var(--muted,#627a76)}
.cpk-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;font-weight:700;
  background:#0f766e;color:#fff;box-shadow:0 4px 12px rgba(15,118,110,.25)}
.cpk-warn{color:#b45309;font-weight:600}
.cpk-actions{margin-top:8px;display:flex;justify-content:flex-end}
.cpk-cancel{border:0;background:none;font:inherit;font-weight:600;color:var(--muted,#627a76);padding:6px 4px;cursor:pointer}
.cpk-hide{display:none!important}`;
  document.head.appendChild(style);

  /* ---------- logic ---------- */
  const cats = () => {
    const s = new Set([DEF]);
    if (list) [...list.options].forEach(o => { const v = String(o.value || '').trim(); if (v) s.add(v); });
    return [...s].sort((a, b) => a === DEF ? -1 : b === DEF ? 1 : a.localeCompare(b));
  };

  const renderPreview = () => {
    const v = getV().trim();
    if (!v) { preview.innerHTML = 'Preview will show here'; return; }
    const hit = cats().find(c => c.toLowerCase() === v.toLowerCase());
    preview.innerHTML = '<span class="cpk-chip">📁 ' + esc(v) + '</span>' +
      (hit ? '<span class="cpk-warn">⚠ "' + esc(hit) + '" already exists — pick it from the list</span>' : '<span>✨ new</span>');
  };

  const showNew = on => {
    card.classList.toggle('cpk-hide', !on);
    addBtn.classList.toggle('on', on);
    if (on) renderPreview();
  };

  const sync = v => {
    const val = String(v ?? getV()).trim();
    if (!val) { sel.value = DEF; showNew(false); return; }
    if (cats().includes(val)) { sel.value = val; showNew(false); }
    else { sel.value = NEW; showNew(true); }
  };

  const build = () => {
    const cur = getV().trim();
    sel.innerHTML = cats().map(c => '<option value="' + esc(c) + '">📁 ' + esc(c) + '</option>').join('') +
      '<option value="' + NEW + '">➕ New category…</option>';
    sync(cur);
  };

  // Catch programmatic writes (reset form, edit product) so the picker follows.
  Object.defineProperty(inp, 'value', { configurable: true, get: getV, set(v) { setV(v); sync(v); } });

  const openNew = () => { setV(''); sel.value = NEW; showNew(true); inp.focus(); };
  const pick = v => { setV(v); sync(v); inp.dispatchEvent(new Event('change', { bubbles: true })); };

  sel.addEventListener('change', () => sel.value === NEW ? openNew() : pick(sel.value));
  addBtn.addEventListener('click', openNew);
  cancel.addEventListener('click', () => pick(DEF));
  inp.addEventListener('input', renderPreview);
  // Typed a name that already exists with other capitals/spaces? Use the existing one, so photos and grouping match.
  inp.addEventListener('blur', () => {
    const v = getV().trim().replace(/\s+/g, ' ');
    const hit = v && cats().find(c => c.toLowerCase() === v.toLowerCase());
    if (hit && hit !== getV()) pick(hit); else if (v !== getV()) setV(v);
  });

  if (list) new MutationObserver(build).observe(list, { childList: true });
  build();
})();
