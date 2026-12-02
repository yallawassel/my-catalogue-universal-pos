/* Raffi admin — pick one or many photos at once for a product.
   The first photo becomes the main photo; the others go straight to "More photos"
   (shown to customers on the product page). */
(() => {
  const inp = document.getElementById('pPhoto');
  if (!inp || inp.dataset.multi) return;
  inp.dataset.multi = '1';
  inp.multiple = true;
  const label = inp.parentNode.querySelector('label');
  if (label) label.textContent = 'Product photos (choose 1 or more)';

  const css = document.createElement('style');
  css.textContent = `.pp-strip{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.pp-strip span{position:relative;width:58px;height:58px;border-radius:10px;overflow:hidden;border:1px solid #e5e7eb;background:#fff}
.pp-strip img{width:100%;height:100%;object-fit:cover}
.pp-strip b{position:absolute;left:3px;top:3px;background:var(--brand,#0f766e);color:#fff;font-size:10px;padding:1px 5px;border-radius:6px}
.pp-note{display:block;margin-top:4px;color:var(--muted,#627a76);font-size:.85em}`;
  document.head.appendChild(css);

  const strip = document.createElement('div'); strip.className = 'pp-strip';
  const note = document.createElement('small'); note.className = 'pp-note';
  note.textContent = 'Tip: select several photos together — the first is the main photo, the rest appear as extra photos customers can swipe.';
  inp.insertAdjacentElement('afterend', note);
  note.insertAdjacentElement('afterend', strip);

  let urls = [];
  const draw = files => {
    urls.forEach(u => URL.revokeObjectURL(u)); urls = files.map(f => URL.createObjectURL(f));
    strip.innerHTML = urls.map((u, i) => `<span><img src="${u}" alt="">${i ? '' : '<b>Main</b>'}</span>`).join('');
  };

  inp.addEventListener('change', () => {
    const files = [...inp.files].filter(f => f.type.startsWith('image/'));
    draw(files);
    if (files.length > 1) {
      // keep only the first as the main photo; the save handler reads pPhoto.files[0]
      try { const dt = new DataTransfer(); dt.items.add(files[0]); inp.files = dt.files; } catch (_) {}
      const rest = files.slice(1);
      note.textContent = `✓ 1 main photo + ${rest.length} more photo(s) uploading… then press Save / Update product.`;
      Promise.resolve(window.mcExtrasAddFiles && window.mcExtrasAddFiles(rest))
        .then(() => { note.textContent = `✓ 1 main photo + ${rest.length} more photo(s) added. Press Save / Update product.`; })
        .catch(e => { note.textContent = '⚠️ ' + (e && e.message || e); });
    } else if (files.length === 1) {
      note.textContent = '✓ Main photo selected. Press Save / Update product.';
    }
  });

  // Clear the preview when the form is reset or another product is opened.
  const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  Object.defineProperty(inp, 'value', { configurable: true, get() { return native.get.call(inp); },
    set(v) { native.set.call(inp, v); if (v === '') { draw([]); note.textContent = 'Tip: select several photos together — the first is the main photo, the rest appear as extra photos customers can swipe.'; } } });
})();
