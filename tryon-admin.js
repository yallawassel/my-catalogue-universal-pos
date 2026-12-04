/* Raffi admin — 👗 AI model photo ("virtual mannequin") for clothing shops.
   On the product form: pick the garment photo, the model, pose and background → an AI photo of a
   (fictional) model wearing the item. Uses AI credits (mc-ai-studio · action "try_on").
   The shop reviews it, then adds it to the product photos. Shown for business type "fashion". */
(() => {
  const $ = id => document.getElementById(id);
  const A = () => window.MCAdmin || {};
  const sb = () => window.MC && MC.sb;
  if (!$('pDescription')) return;

  const MODELS = [['woman', '👩 Woman'], ['man', '👨 Man'], ['plus_woman', '👩 Woman · plus size'], ['plus_man', '👨 Man · plus size'], ['girl', '👧 Girl (kids)'], ['boy', '👦 Boy (kids)']];
  const LOOKS = [['mediterranean', 'Mediterranean / Arab'], ['fair', 'Fair skin'], ['medium', 'Olive skin'], ['dark', 'Dark skin'], ['asian', 'East-Asian']];
  const POSES = [['front', 'Standing, front'], ['walk', 'Walking'], ['side', 'Side angle'], ['sit', 'Sitting']];
  const BGS = [['studio', 'Grey studio'], ['white', 'White'], ['boutique', 'Boutique'], ['street', 'City street'], ['beach', 'Beach']];
  const opt = list => list.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');

  const css = document.createElement('style');
  css.textContent = `.to-box{margin:14px 0;border-radius:18px;padding:14px;background:linear-gradient(135deg,#fdf2f8,#f5f3ff 55%,#ecfeff);border:1.5px solid #f0abfc}
.to-box h3{margin:0 0 4px;font-size:17px}.to-box .hint{margin:0 0 10px}
.to-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.to-grid label{font-size:12px;font-weight:800;display:block;margin-bottom:3px}.to-grid select{width:100%}
.to-src{display:flex;gap:10px;align-items:center;margin:10px 0}.to-src img{width:64px;height:64px;object-fit:cover;border-radius:12px;background:#fff;border:1px solid #e5e7eb}
.to-go{width:100%;justify-content:center;margin-top:10px;padding:13px;font-weight:800;border:0;border-radius:14px;color:#fff;background:linear-gradient(135deg,#db2777,#7c3aed);cursor:pointer;font-size:15px}
.to-go:disabled{opacity:.6;cursor:wait}
.to-out{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin-top:12px}
.to-out figure{margin:0;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb}
.to-out img{width:100%;aspect-ratio:2/3;object-fit:cover;display:block}
.to-out figcaption{display:flex;gap:6px;padding:6px}.to-out figcaption button{flex:1;font-size:12px;padding:7px 4px}
.to-more{background:#fff8;border:1px dashed #d8b4fe;border-radius:14px;padding:10px;margin:0 0 10px}.to-more small{color:#6b7280}
.to-extras{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.to-extras span{position:relative}.to-extras img{width:58px;height:58px;object-fit:cover;border-radius:10px;border:1px solid #e5e7eb;background:#fff}
.to-extras button{position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;border:0;background:#111;color:#fff;font-size:11px;cursor:pointer;line-height:1}
.to-add{display:flex;gap:8px;flex-wrap:wrap}.to-add select{flex:1;min-width:160px}
.to-msg{font-size:13px;font-weight:700;margin-top:8px;min-height:18px}
.to-note{font-size:11.5px;color:#6b7280;margin-top:8px}
body:not(.bt-fashion) #toBox{display:none}`;
  document.head.appendChild(css);

  const box = document.createElement('div'); box.id = 'toBox'; box.className = 'to-box';
  box.innerHTML = `<h3>👗 AI model photo</h3><p class="hint">Show this piece on a model — no photographer needed. Photograph the clothing laid flat or on a hanger, choose a model, and get a realistic photo for your catalogue and Instagram.</p>
    <div class="to-src"><img id="toSrcImg" alt=""><div style="flex:1"><label for="toSrcFile" style="font-size:12px;font-weight:800">Main piece (e.g. the jacket)</label>
      <select id="toSrcPick"><option value="main">Use the product's main photo</option><option value="upload">Upload another photo…</option></select>
      <input id="toSrcFile" type="file" accept="image/*" hidden></div></div>
    <div class="to-more"><b>＋ Wear it with other pieces</b> <small>(optional · up to 2 · +1 credit each)</small>
      <div class="to-extras" id="toExtras"></div>
      <div class="to-add"><select id="toPickProd"><option value="">Add a piece from my products…</option></select><button type="button" class="btn" id="toUpBtn">📷 Upload a piece</button><input id="toUpFile" type="file" accept="image/*" hidden></div></div>
    <div class="to-grid"><div><label for="toModel">Model</label><select id="toModel">${opt(MODELS)}</select></div>
      <div><label for="toLook">Look</label><select id="toLook">${opt(LOOKS)}</select></div>
      <div><label for="toPose">Pose</label><select id="toPose">${opt(POSES)}</select></div>
      <div><label for="toBg">Background</label><select id="toBg">${opt(BGS)}</select></div>
      <div><label for="toFrame">Framing</label><select id="toFrame"><option value="full">Full body</option><option value="half">Waist up</option></select></div></div>
    <button type="button" class="to-go" id="toGo">✨ Create model photo</button>
    <div class="to-msg" id="toMsg"></div><div class="to-out" id="toOut"></div>
    <p class="to-note">The model is a fictional AI person. Check the photo matches the real piece (colour, print, details) before you publish it. Failed photos are refunded automatically.</p>`;
  $('pDescription').insertAdjacentElement('afterend', box);

  let file = null, results = [], credits = null, extras = [];
  const objUrl = s => typeof s === 'string' ? s : URL.createObjectURL(s);
  function drawExtras() {
    $('toExtras').innerHTML = extras.map((x, i) => `<span><img src="${objUrl(x)}" alt=""><button type="button" data-to-del="${i}" title="Remove">✕</button></span>`).join('');
    const full = extras.length >= 2; $('toPickProd').disabled = full; $('toUpBtn').disabled = full;
    const base = 3; $('toGo').dataset.cost = base + extras.length;
    $('toGo').textContent = `✨ Create model photo · ${base + extras.length} credits` + (credits != null ? ` (you have ${credits})` : '');
  }
  function fillProducts() {
    const id = $('productId').value, list = (A().products || []).filter(p => p.image && p.id !== id).slice(0, 300);
    $('toPickProd').innerHTML = '<option value="">Add a piece from my products…</option>' + list.map(p => `<option value="${p.id}">${String(p.name).replace(/[<&]/g, '')}</option>`).join('');
  }
  const msg = (t, bad) => { $('toMsg').textContent = t; $('toMsg').style.color = bad ? '#b3261e' : ''; };
  function mainPhoto() {
    const id = $('productId').value, p = id && (A().products || []).find(x => x.id === id);
    const f = $('pPhoto').files && $('pPhoto').files[0];
    return f || (p && p.image) || null;
  }
  function source() { return $('toSrcPick').value === 'upload' ? file : mainPhoto(); }
  function drawSrc() {
    const s = source(), img = $('toSrcImg');
    if (!s) { img.removeAttribute('src'); img.style.visibility = 'hidden'; return; }
    img.style.visibility = ''; img.src = typeof s === 'string' ? s : URL.createObjectURL(s);
  }
  async function loadCredits() {
    const b = A().biz; if (!b || !sb()) return;
    try { const r = await sb().rpc('mc_saas_ai_get_wallet', { p_business_id: b.id }); const row = Array.isArray(r.data) ? r.data[0] : r.data; credits = Number(row?.credits_balance ?? row?.balance ?? 0); } catch (_) { credits = null; }
    drawExtras();
  }
  function loadImage(src) {
    return new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => rej(Error('Could not read the photo.')); i.src = typeof src === 'string' ? src : URL.createObjectURL(src); });
  }
  async function toB64(src) {
    const img = await loadImage(src), s = Math.min(1, 1536 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .9).split(',')[1];
  }
  function drawOut() {
    $('toOut').innerHTML = results.map((u, i) => `<figure><img src="${u}" alt="AI model photo"><figcaption><button type="button" class="btn primary" data-to-add="${i}">＋ Add to photos</button><button type="button" class="btn" data-to-main="${i}" title="Use as the main photo">⭐ Main</button><a class="btn" href="${u}" target="_blank" rel="noopener" style="flex:0 0 auto;padding:7px 9px">↗</a></figcaption></figure>`).join('');
  }

  $('toPickProd').addEventListener('focus', fillProducts);
  $('toPickProd').addEventListener('change', () => { const p = (A().products || []).find(x => x.id === $('toPickProd').value); if (p && p.image && extras.length < 2) { extras.push(p.image); drawExtras(); } $('toPickProd').value = ''; });
  $('toUpBtn').addEventListener('click', () => $('toUpFile').click());
  $('toUpFile').addEventListener('change', () => { const f = $('toUpFile').files[0]; if (f && extras.length < 2) { extras.push(f); drawExtras(); } $('toUpFile').value = ''; });
  $('toExtras').addEventListener('click', e => { const b = e.target.closest('[data-to-del]'); if (b) { extras.splice(Number(b.dataset.toDel), 1); drawExtras(); } });
  $('toSrcPick').addEventListener('change', () => { if ($('toSrcPick').value === 'upload' && !file) $('toSrcFile').click(); drawSrc(); });
  $('toSrcFile').addEventListener('change', () => { file = $('toSrcFile').files[0] || null; if (!file) $('toSrcPick').value = 'main'; drawSrc(); });
  $('pPhoto').addEventListener('change', drawSrc);
  $('toOut').addEventListener('click', e => {
    const m = e.target.closest('[data-to-main]');
    if (m) { const u = results[Number(m.dataset.toMain)]; if (window.mcMakeMainPhoto) mcMakeMainPhoto(u).then(ok => { if (ok) { m.textContent = '✓ Main photo'; m.disabled = true; } }); return; }
    const b = e.target.closest('[data-to-add]'); if (!b) return;
    const u = results[Number(b.dataset.toAdd)];
    if (window.mcExtrasAddUrls) { mcExtrasAddUrls([u]); b.textContent = '✓ Added — press Save'; b.disabled = true; }
  });
  $('toGo').addEventListener('click', async () => {
    const b = A().biz; if (!b) return;
    const src = source(); if (!src) { msg('Add a clothing photo first (main photo or upload).', true); return; }
    $('toGo').disabled = true; msg('Creating the photo… this takes about 30–60 seconds.');
    try {
      const image_base64 = await toB64(src);
      const extra_images = [];
      for (const x of extras) extra_images.push({ image_base64: await toB64(x), image_mime: 'image/jpeg' });
      const { data, error } = await sb().functions.invoke('mc-ai-studio', { body: { action: 'try_on', business_id: b.id, product_name: $('pName').value.trim(), model: $('toModel').value, look: $('toLook').value, pose: $('toPose').value, background: $('toBg').value, framing: $('toFrame').value, image_base64, image_mime: 'image/jpeg', extra_images } });
      let err = data && data.error;
      if (error && !err) { try { const j = error.context && error.context.json ? await error.context.json() : null; err = (j && j.error) || error.message; } catch (_) { err = error.message; } }
      if (err || !data || !data.image_url) throw Error(err || 'The AI photo could not be made.');
      results.unshift(data.image_url); drawOut(); msg(`✅ Ready (${data.credits_charged} credits used). Press “Add to photos” (then Save / Update product) or “⭐ Main” to show it on the catalogue card.`);
    } catch (e) { msg('⚠️ ' + e.message + (/credit/i.test(e.message) ? ' — ask Raffi to top up your AI credits.' : ''), true); }
    $('toGo').disabled = false; loadCredits();
  });

  // reset when another product is opened
  const pid = $('productId'), native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  const prev = Object.getOwnPropertyDescriptor(pid, 'value');
  Object.defineProperty(pid, 'value', { configurable: true, get() { return prev ? prev.get.call(pid) : native.get.call(pid); },
    set(v) { (prev ? prev.set : native.set).call(pid, v); results = []; file = null; extras = []; drawExtras(); $('toSrcPick').value = 'main'; drawOut(); msg(''); setTimeout(drawSrc, 50); } });
  document.addEventListener('mc:biztype', e => { if (e.detail && e.detail.type === 'fashion') { loadCredits(); drawSrc(); } });
  drawSrc(); drawExtras();
})();
