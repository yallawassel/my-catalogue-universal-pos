/* Raffi — Category picker for the Add / edit product form.
   Turns the free-text #pCategory field into a dropdown of existing categories
   plus a "➕ New category…" choice that reveals a text box.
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

  const sel = document.createElement('select');
  sel.id = 'pCategorySel';
  sel.setAttribute('aria-label', 'Category');
  inp.parentNode.insertBefore(sel, inp);

  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'cat-pick-back';
  back.textContent = '↩ Choose from list';
  inp.insertAdjacentElement('afterend', back);

  inp.removeAttribute('list');           // no more half-working datalist popup
  inp.placeholder = 'Type the new category name';
  inp.autocomplete = 'off';

  const style = document.createElement('style');
  style.textContent = '#pCategorySel{width:100%}' +
    '.cat-pick-new #pCategory{margin-top:8px}' +
    '.cat-pick-back{margin-top:6px;background:none;border:0;padding:4px 0;color:inherit;opacity:.7;font:inherit;font-size:.9em;cursor:pointer;text-decoration:underline}' +
    '.cat-pick-hide{display:none!important}';
  document.head.appendChild(style);

  const cats = () => {
    const s = new Set([DEF]);
    if (list) [...list.options].forEach(o => { const v = String(o.value || '').trim(); if (v) s.add(v); });
    return [...s].sort((a, b) => a === DEF ? -1 : b === DEF ? 1 : a.localeCompare(b));
  };

  let newMode = false;
  const showNew = on => {
    newMode = on;
    inp.classList.toggle('cat-pick-hide', !on);
    back.classList.toggle('cat-pick-hide', !on);
    inp.parentNode.classList.toggle('cat-pick-new', on);
  };

  const build = () => {
    const cur = getV().trim();
    const all = cats();
    sel.innerHTML = all.map(c => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join('') +
      '<option value="' + NEW + '">➕ New category…</option>';
    sync(cur);
  };

  // Reflect the current #pCategory value in the dropdown.
  const sync = v => {
    const val = String(v ?? getV()).trim();
    if (!val) { sel.value = DEF; showNew(false); return; }
    if (cats().includes(val)) { sel.value = val; showNew(false); }
    else { sel.value = NEW; showNew(true); }
  };

  // Catch programmatic writes (reset form, edit product) so the dropdown follows.
  Object.defineProperty(inp, 'value', {
    configurable: true,
    get: getV,
    set(v) { setV(v); sync(v); }
  });

  sel.addEventListener('change', () => {
    if (sel.value === NEW) {
      setV('');
      showNew(true);
      inp.focus();
      return;
    }
    setV(sel.value);
    showNew(false);
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  });

  back.addEventListener('click', () => {
    setV(DEF);
    sync(DEF);
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  });

  // Rebuild whenever admin.html refreshes the category list.
  if (list) new MutationObserver(build).observe(list, { childList: true });
  build();
})();
