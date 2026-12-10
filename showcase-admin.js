/* Raffi — admin card for the Catering & Events showcase: cover photos, intro, services and gallery. */
(() => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.MCAdmin || {}, sb = () => window.MC.sb, biz = () => A().biz;
  const say = (m, e) => (A().setStatus ? A().setStatus(m, e) : alert(m));
  let sc = null, dirty = false;
  const blank = () => ({ intro: { eyebrow: '', title: '', text: '' }, slides: [], services: [], gallery: [], gallery_title: '' });

  async function up(file) {
    const b = biz(); const o = await window.MC.optimizeImage(file, 2000, .88), ext = o.type === 'image/webp' ? 'webp' : 'jpg', path = b.id + '/showcase-' + crypto.randomUUID() + '.' + ext;
    const r = await sb().storage.from('mc-saas-images').upload(path, o, { upsert: false, contentType: o.type }); if (r.error) throw r.error;
    return sb().storage.from('mc-saas-images').getPublicUrl(path).data.publicUrl;
  }
  const cats = () => [...new Set((A().products || []).map(p => p.category || 'Products'))].sort();
  const pic = (url, key) => `<label class="sx-pic" title="Change photo">${url ? `<img src="${esc(url)}" alt="">` : '<span>＋ Photo</span>'}<input type="file" accept="image/*" data-sx-file="${key}" hidden></label>`;

  function draw() {
    const box = $('sxBody'); if (!box || !sc) return;
    const isEv = (biz() && biz().catalogue_template) === 'events';
    $('sxNote').innerHTML = isEv ? '✅ Your catalogue uses the <b>Catering &amp; Events</b> template, so this shows at the top of it.' : '⚠️ This shows only with the <b>Catering &amp; Events</b> template. Choose it above and press Save design.';
    box.innerHTML = `
      <h3>1. Cover photos <small>(up to 6 — they change every 5 seconds)</small></h3>
      <div class="sx-list">${sc.slides.map((x, i) => `<div class="sx-row">${pic(x.image, 'slides.' + i)}<div class="sx-f">
        <input placeholder="Big title (e.g. AIDA HOMEMADE CATERING)" data-sx="slides.${i}.title" value="${esc(x.title)}">
        <input placeholder="Small line above (e.g. The taste of homemade food)" data-sx="slides.${i}.tagline" value="${esc(x.tagline)}">
        <input placeholder="Short sentence (optional)" data-sx="slides.${i}.text" value="${esc(x.text)}"></div><button type="button" class="btn sx-x" data-sx-del="slides.${i}">✕</button></div>`).join('')}</div>
      ${sc.slides.length < 6 ? '<label class="btn">＋ Add cover photos<input type="file" accept="image/*" multiple data-sx-add="slides" hidden></label>' : ''}
      <h3>2. Welcome text <small>(optional)</small></h3>
      <div class="sx-f"><input placeholder="Small line (e.g. Welcome)" data-sx="intro.eyebrow" value="${esc(sc.intro.eyebrow)}"><input placeholder="Title (e.g. Homemade food for every celebration)" data-sx="intro.title" value="${esc(sc.intro.title)}"><textarea rows="3" placeholder="A few words about you" data-sx="intro.text">${esc(sc.intro.text)}</textarea></div>
      <h3>3. Your services <small>(up to 8 — e.g. Party events, Weddings, Corporate)</small></h3>
      <div class="sx-list">${sc.services.map((x, i) => `<div class="sx-row">${pic(x.image, 'services.' + i)}<div class="sx-f">
        <input placeholder="Title (e.g. PARTY EVENTS)" data-sx="services.${i}.title" value="${esc(x.title)}">
        <textarea rows="3" placeholder="Description" data-sx="services.${i}.text">${esc(x.text)}</textarea>
        <select data-sx="services.${i}.category"><option value="">“Ask us” button → WhatsApp</option>${cats().map(c => `<option ${c === x.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><small class="hint">The button opens this menu (category) of your catalogue.</small></div>
        <div class="sx-mv"><button type="button" class="btn" data-sx-up="services.${i}">↑</button><button type="button" class="btn sx-x" data-sx-del="services.${i}">✕</button></div></div>`).join('')}</div>
      ${sc.services.length < 8 ? '<button type="button" class="btn" data-sx-new="services">＋ Add a service</button>' : ''}
      <h3>4. Gallery <small>(up to 24 photos from your events)</small></h3>
      <input placeholder="Gallery title (default: Our events)" data-sx="gallery_title" value="${esc(sc.gallery_title)}" style="max-width:360px">
      <div class="sx-gal">${sc.gallery.map((u, i) => `<div><img src="${esc(u)}" alt=""><button type="button" data-sx-del="gallery.${i}">✕</button></div>`).join('')}</div>
      ${sc.gallery.length < 24 ? '<label class="btn">＋ Add gallery photos<input type="file" accept="image/*" multiple data-sx-add="gallery" hidden></label>' : ''}`;
    $('sxSave').disabled = !dirty;
  }
  const setPath = (path, v) => { const k = path.split('.'); let o = sc; while (k.length > 1) o = o[k.shift()]; o[k[0]] = v; };
  const delPath = path => { const k = path.split('.'), i = +k.pop(); let o = sc; k.forEach(x => o = o[x]); o.splice(i, 1); };
  const touch = () => { dirty = true; $('sxSave').disabled = false; };

  function mount() {
    const sec = document.querySelector('[data-page-id="design"]'); if (!sec || $('sxCard')) return;
    const c = document.createElement('div'); c.id = 'sxCard'; c.className = 'bn-card sx-card';
    c.innerHTML = `<div class="bn-top"><div><h2 style="margin:0">✨ Catering showcase</h2><p class="hint" style="margin:4px 0 0">Big elegant photos, your services and a gallery — like a real catering website, above your menus.</p><p class="hint" id="sxNote"></p></div><button class="btn primary" id="sxSave" type="button" disabled>Save showcase</button></div><div id="sxBody"></div>`;
    const bn = $('bnCard'); bn ? bn.insertAdjacentElement('beforebegin', c) : sec.appendChild(c);
    const st = document.createElement('style'); st.textContent = `.sx-card h3{margin:18px 0 8px;font-size:16px}.sx-card h3 small{font-weight:400;color:#6b7280}.sx-list{display:grid;gap:10px;margin-bottom:8px}
      .sx-row{display:grid;grid-template-columns:120px 1fr auto;gap:10px;align-items:start;background:#f8faf9;border:1px solid #e3ebe6;border-radius:12px;padding:10px}
      .sx-f{display:grid;gap:6px}.sx-f input,.sx-f textarea,.sx-f select,.sx-card>div>input{width:100%}
      .sx-pic{display:grid;place-items:center;width:120px;height:120px;border-radius:10px;overflow:hidden;background:#e9efeb;cursor:pointer;color:#47614f;font-weight:700}
      .sx-pic img{width:100%;height:100%;object-fit:cover}.sx-mv{display:grid;gap:6px}.sx-x{color:#b91c1c}
      .sx-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:8px;margin:8px 0}.sx-gal div{position:relative}.sx-gal img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;display:block}
      .sx-gal button{position:absolute;top:4px;right:4px;border:0;border-radius:99px;background:#000a;color:#fff;width:24px;height:24px;cursor:pointer}
      @media(max-width:600px){.sx-row{grid-template-columns:90px 1fr}.sx-pic{width:90px;height:90px}.sx-row>.sx-x,.sx-mv{grid-column:1/-1;display:flex}}`;
    document.head.appendChild(st);
    c.addEventListener('input', e => { const f = e.target.closest('[data-sx]'); if (f) { setPath(f.dataset.sx, f.value); touch(); } });
    c.addEventListener('change', async e => {
      const f = e.target.closest('[data-sx]'); if (f && f.tagName === 'SELECT') { setPath(f.dataset.sx, f.value); touch(); return; }
      const one = e.target.closest('[data-sx-file]'), many = e.target.closest('[data-sx-add]');
      try {
        if (one && one.files[0]) { say('Uploading photo…'); setPath(one.dataset.sxFile + '.image', await up(one.files[0])); touch(); draw(); say('✓ Photo uploaded. Press Save showcase.'); }
        if (many && many.files.length) {
          const key = many.dataset.sxAdd, max = key === 'slides' ? 6 : 24; say('Uploading ' + many.files.length + ' photo(s)…');
          for (const file of many.files) { if (sc[key].length >= max) break; const u = await up(file); sc[key].push(key === 'slides' ? { image: u, title: '', tagline: '', text: '' } : u); draw(); }
          touch(); draw(); say('✓ Photos uploaded. Press Save showcase.');
        }
      } catch (x) { say('Could not upload: ' + x.message, true); }
    });
    c.addEventListener('click', e => {
      const d = e.target.closest('[data-sx-del]'); if (d) { delPath(d.dataset.sxDel); touch(); draw(); return; }
      const n = e.target.closest('[data-sx-new]'); if (n) { sc.services.push({ image: '', title: '', text: '', category: '' }); touch(); draw(); return; }
      const u = e.target.closest('[data-sx-up]'); if (u) { const i = +u.dataset.sxUp.split('.')[1]; if (i > 0) { const a = sc.services; [a[i - 1], a[i]] = [a[i], a[i - 1]]; touch(); draw(); } }
    });
    $('sxSave').onclick = async () => {
      const b = biz(); if (!b) return; $('sxSave').disabled = true;
      const clean = { intro: sc.intro, gallery_title: sc.gallery_title, slides: sc.slides.filter(x => x.image), services: sc.services.filter(x => x.title || x.image || x.text), gallery: sc.gallery };
      const r = await sb().rpc('mc_saas_save_showcase', { p_business_id: b.id, p_showcase: clean });
      if (r.error) { say('Could not save: ' + r.error.message, true); $('sxSave').disabled = false; return; }
      b.showcase = clean; dirty = false; say('✅ Showcase saved. Your customers see it now.');
      const f = $('dsFrame'); if (f && f.contentWindow) try { f.contentWindow.location.reload(); } catch (_) { }
    };
  }
  function load() { const b = biz(); if (!b) return; mount(); if (!dirty) sc = Object.assign(blank(), JSON.parse(JSON.stringify(b.showcase || {}))); sc.intro = Object.assign({ eyebrow: '', title: '', text: '' }, sc.intro || {}); draw(); }
  document.addEventListener('mc:ready', () => { dirty = false; load(); });
  window.addEventListener('hashchange', () => { if (location.hash === '#design') load(); });
  if (biz()) load();
})();
