/* Raffi — client accounts & invoice history, read-only copy from the shop's own POS (tables: sql/V52_CLIENT_LEDGER.sql). */
(() => {
  const { sb, esc, fetchAll } = MC, $ = id => document.getElementById(id);
  let biz, book, all = [], clients = [], kind = 'c', view = 'clients', cur = null, invs = null, moves = null, seq = 0;
  const r2 = n => Math.round((Number(n) || 0) * 100) / 100 || 0;
  const usd = n => (r2(n) < 0 ? '−' : '') + '$' + Math.abs(r2(n)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const day = s => s ? String(s).slice(8, 10) + '/' + String(s).slice(5, 7) + '/' + String(s).slice(0, 4) : '—';
  const pad = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const bal = n => r2(n) > 0 ? `<span class="debit">${usd(n)}</span>` : r2(n) < 0 ? `<span class="credit">${usd(-n)}</span>` : usd(0);
  const side = n => r2(n) > 0 ? 'Owes us' : r2(n) < 0 ? 'We owe' : 'Settled';
  const no = i => i.number || i.inv_type + '-' + i.inv_id;
  const file = s => String(s).replace(/[\\/:*?"<>|&#']+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  const need = r => { if (r.error) throw Error(r.error.message); return r.data; };
  const from = (t, c) => sb.from('mc_saas_ledger_' + t).select(c).eq('business_id', biz.id).eq('book', book);

  /* ---------- documents: one description → print, PDF and Excel ---------- */
  // doc = { title, name, sub:[], cols:[[label, isNumber]], rows:[[...]], totals:[[label, number]] }
  // the PDF library drops ordinary spaces between Arabic words, so they become no-break spaces there
  const ar = h => h.replace(/([\u0600-\u06FF]) (?=[\u0600-\u06FF])/g, '$1\u00a0');
  const cell = (v, n) => n ? (v === '' || v == null ? '' : typeof v === 'number' ? usd(v) : esc(v)) : esc(v);
  const css = `.d{font:12px/1.4 Arial,sans-serif;color:#111;background:#fff}.d .t{display:flex;justify-content:space-between;gap:16px;border-bottom:3px solid #173f35;padding-bottom:10px;margin-bottom:10px}.d img{max-height:52px;max-width:150px}.d h1{font-size:19px;margin:0}.d .m{text-align:right}.d table{width:100%;border-collapse:collapse}.d th{background:#eef4f0;text-align:left;padding:6px;font-size:11px}.d td{text-align:left;padding:5px 6px;border-bottom:1px solid #e1e8e3;vertical-align:top}.d td.r,.d .r{text-align:right;white-space:nowrap}.d tr{break-inside:avoid}.d .s{margin:12px 0 0 auto;width:290px}.d .s tr:last-child td{font-weight:bold;font-size:15px;border-top:2px solid #111}`;
  const page = (d, rows, first, last, foot) => `<div class="d">${first ? `<div class="t"><div>${biz.logo_url ? `<img crossorigin="anonymous" src="${esc(biz.logo_url)}" alt=""><br>` : ''}<b style="font-size:16px">${esc(biz.company_name)}</b></div><div class="m"><h1>${esc(d.title)}</h1>${d.sub.map(x => `<div dir="auto">${esc(x)}</div>`).join('')}</div></div>` : ''}
    <table><thead><tr>${d.cols.map(c => `<th class="${c[1] ? 'r' : ''}">${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${d.cols[i][1] ? 'r' : ''}"${d.cols[i][1] ? '' : ' dir="auto"'}>${cell(v, d.cols[i][1])}</td>`).join('')}</tr>`).join('')}</tbody></table>
    ${last && d.totals.length ? `<table class="s">${d.totals.map(t => `<tr><td>${esc(t[0])}</td><td class="r">${usd(t[1])}</td></tr>`).join('')}</table>` : ''}${foot ? `<div style="color:#555;margin-top:8px">${foot}</div>` : ''}</div>`;
  const lib = (src, ok) => new Promise((res, rej) => { if (ok()) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(Error('Could not load. Check the internet connection.')); document.head.appendChild(s); });
  const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  function print(d) {
    const f = $('printFrame');
    f.onload = () => { f.onload = null; setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); }, 300); };
    f.srcdoc = `<!doctype html><meta charset="utf-8"><title>${esc(d.name)}</title><style>@page{size:A4;margin:12mm}body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}${css}</style>${page(d, d.rows, true, true)}`;
  }
  async function pdf(d) {
    if (d.rows.length > 1500) throw Error(`${d.rows.length.toLocaleString('en-US')} rows is too long for a PDF here. Pick a year, dates or a client, or use Excel or Print.`);
    await lib('https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.1/dist/html2pdf.bundle.min.js', () => !!window.html2pdf);
    // A4 pages are filled by measured height, so a long list never becomes one oversized picture
    const wrap = document.createElement('div'); wrap.style.cssText = 'position:fixed;left:-12000px;top:0'; document.body.appendChild(wrap);
    const box = () => { const b = document.createElement('div'); b.style.cssText = 'width:190mm;background:#fff'; wrap.appendChild(b); return b; };
    try {
      const m = box(); m.innerHTML = `<style>${css}</style>` + ar(page(d, d.rows, true, true));
      await Promise.all([...m.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
      const max = m.offsetWidth * 262 / 190, hs = [...m.querySelectorAll('tbody')][0].children, h = e => e ? e.getBoundingClientRect().height : 0;
      const head = h(m.querySelector('.t')) + 10, th = h(m.querySelector('thead')), tail = h(m.querySelector('.s')) + 14, pages = [[]]; let y = head + th;
      d.rows.forEach((r, i) => { const x = h(hs[i]); if (y + x > max && pages[pages.length - 1].length) { pages.push([]); y = th; } pages[pages.length - 1].push(r); y += x; });
      if (y + tail > max && pages[pages.length - 1].length > 1) pages.push([pages[pages.length - 1].pop()]);
      let w = html2pdf().set({ margin: 10, image: { type: 'jpeg', quality: .92 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' }, jsPDF: { unit: 'mm', format: 'a4' } });
      pages.forEach((rows, i) => {
        const b = box(); b.innerHTML = `<style>${css}</style>` + ar(page(d, rows, !i, i === pages.length - 1, `Page ${i + 1} of ${pages.length}`));
        if (i) w = w.get('pdf').then(p => { p.addPage(); });
        w = w.from(b).toContainer().toCanvas().toPdf();
      });
      return await w.outputPdf('blob');
    } finally { wrap.remove(); }
  }
  async function excel(d) {
    await lib('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js', () => !!window.XLSX);
    const top = [[biz.company_name], [d.title], ...d.sub.map(x => [x]), []], aoa = [...top, d.cols.map(c => c[0]), ...d.rows.map(r => r.map(v => typeof v === 'number' ? r2(v) : v)), [], ...d.totals.map(t => [...Array(Math.max(0, d.cols.length - 2)).fill(''), t[0], r2(t[1])])];
    const ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = d.cols.map((c, i) => ({ wch: Math.min(48, Math.max(12, ...d.rows.slice(0, 300).map(r => String(r[i] ?? '').length + 2))) }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Raffi'); XLSX.writeFile(wb, d.name + '.xlsx');
  }
  const buttons = share => `<button data-act="print">🖨 Print</button><button data-act="pdf">PDF</button><button data-act="excel">Excel</button>${share ? '<button data-act="share">Share PDF</button>' : ''}<span class="hint" role="status"></span>`;
  function wire(el, make) {
    el.onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return; const out = el.querySelector('[role=status]'); b.disabled = true; out.textContent = 'Preparing…'; out.className = 'hint';
      try {
        const d = await make(); if (!d.rows.length) throw Error('Nothing to export.');
        if (b.dataset.act === 'print') print(d); else if (b.dataset.act === 'excel') await excel(d);
        else { const blob = await pdf(d), f = new File([blob], d.name + '.pdf', { type: 'application/pdf' });
          if (b.dataset.act === 'share' && navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: d.name }).catch(x => { if (x.name !== 'AbortError') save(blob, f.name); }); else save(blob, f.name); }
        out.textContent = '';
      } catch (x) { out.textContent = x.message; out.className = 'err'; } b.disabled = false;
    };
  }

  /* ---------- clients and suppliers (same screens; suppliers are accounts starting with 40) ---------- */
  const sup = c => String(c.account_id).startsWith('40'), word = () => kind === 's' ? 'suppliers' : 'clients';
  function setKind(k) { if (k !== kind) { $('cq').value = ''; $('cf').value = 'all'; $('cs').value = 'debt'; $('cAt').value = ''; } kind = k; clients = all.filter(c => sup(c) === (k === 's')); $('cq').placeholder = `Search ${word().slice(0, -1)} name or phone`; drawClients(); }
  const D = s => String(s || '').slice(0, 10);
  // balance on the chosen day (today's POS balance minus later movements) and the date of the oldest unpaid part,
  // counting payments against the oldest invoices first
  function position(c) {
    const at = $('cAt').value; if (!moves) return { b: r2(c.balance_usd), since: '' };
    const m = moves.get(c.account_id) || []; let b = Number(c.balance_usd), since = '', n = 0;
    if (at) for (const e of m) if (e.d > at) b -= e.v;
    b = r2(b);
    const g = sup(c) ? -1 : 1; // for a supplier the open side is what we owe
    if (b * g > 0) { let left = b * g; for (let i = m.length - 1; i >= 0 && left > .005; i--) if (m[i].v * g > 0 && (!at || m[i].d <= at)) { left -= m[i].v * g; since = m[i].d; n++; } }
    return { b, since, n };
  }
  const age = d => { const n = Math.round((new Date($('cAt').value || iso(new Date())) - new Date(d)) / 864e5); return n < 1 ? 'today' : n === 1 ? '1 day' : n + ' days'; };
  function shownClients() {
    const q = $('cq').value.trim().toLowerCase(), dq = q.replace(/\D/g, ''), f = $('cf').value, s = $('cs').value, g = kind === 's' ? -1 : 1;
    return clients.map(c => ({ ...c, ...position(c) })).filter(c => (f === 'all' || (f === 'owes' ? c.b > 0 : f === 'credit' ? c.b < 0 : c.b === 0)) && (!q || c.name.toLowerCase().includes(q) || (dq.length > 2 && c.phone.replace(/\D/g, '').includes(dq))))
      .sort((a, b) => s === 'name' ? a.name.localeCompare(b.name) : s === 'old' ? (a.since || '9').localeCompare(b.since || '9') || (b.b - a.b) * g : s === 'pay' ? String(a.last_payment_at || '').localeCompare(String(b.last_payment_at || '')) || (b.b - a.b) * g : (b.b - a.b) * g);
  }
  function drawClients() {
    const list = shownClients(), pos = list.filter(c => c.b > 0), neg = list.filter(c => c.b < 0), sum = a => a.reduce((t, c) => t + c.b, 0);
    $('tOwes').textContent = usd(sum(pos)); $('nOwes').textContent = `${pos.length} ${word()} owe us`; $('tCred').textContent = usd(-sum(neg)); $('nCred').textContent = `We owe ${neg.length} ${word()}`; $('tNet').textContent = usd(sum(list));
    $('cInfo').textContent = `${list.length} of ${clients.length} ${word()} · balances ${$('cAt').value ? 'at the end of ' + day($('cAt').value) : 'as of today'}${moves ? '' : ' · loading dates…'}`;
    $('cList').innerHTML = list.length ? `<table><thead><tr><th>${kind === 's' ? 'Supplier' : 'Client'}</th><th>Last invoice</th><th>Last payment</th><th>${kind === 's' ? 'We owe since' : 'Owes since'}</th><th class="r">Balance</th></tr></thead><tbody>${list.map(c => `<tr data-k="${esc(c.account_id)}" tabindex="0"><td dir="auto"><b>${esc(c.name)}</b>${c.phone ? `<div class="hint" dir="ltr" style="text-align:start">${esc(c.phone)}</div>` : ''}</td><td class="nowrap">${day(c.last_invoice_at)}</td><td class="nowrap">${day(c.last_payment_at)}</td><td class="nowrap">${c.since ? `${day(c.since)}<div class="hint">${age(c.since)}</div>` : ''}</td><td class="r">${bal(c.b)}<div class="hint">${side(c.b)}</div></td></tr>`).join('')}</tbody></table>` : `<p class="hint">No ${word()} match.</p>`;
  }
  const clientsDoc = () => { const l = shownClients(), s = f => l.filter(c => f(c.b)).reduce((t, c) => t + c.b, 0), at = $('cAt').value || iso(new Date());
    return { title: kind === 's' ? 'Supplier balances' : 'Client balances', name: file(`${kind === 's' ? 'Supplier' : 'Client'} balances ${at}`), sub: [`${$('cf').selectedOptions[0].text} · ${l.length} ${word()}`, `Balances on ${day(at)}`], cols: [[kind === 's' ? 'Supplier' : 'Client'], ['Phone'], ['Last invoice'], ['Last payment'], [kind === 's' ? 'We owe since' : 'Owes since'], ['Status'], ['Balance', 1]], rows: l.map(c => [c.name, c.phone, day(c.last_invoice_at), day(c.last_payment_at), c.since ? day(c.since) : '', side(c.b), Math.abs(c.b)]), totals: [['They owe us', s(b => b > 0)], ['We owe them', -s(b => b < 0)], ['Net', s(() => true)]] }; };
  async function loadMoves() {
    const bk = book, l = need(await fetchAll(() => from('entries', 'account_id,entry_date,debit_usd,credit_usd').order('entry_date').order('jr_type').order('jr_id').order('row_nb')));
    if (bk !== book) return; const m = new Map(); l.forEach(e => { if (!m.has(e.account_id)) m.set(e.account_id, []); m.get(e.account_id).push({ d: D(e.entry_date), v: Number(e.debit_usd) - Number(e.credit_usd) }); });
    moves = m; drawClients();
  }

  async function openClient(id) {
    const my = ++seq, c = clients.find(x => x.account_id === id), v = $('vClient'); show('client'); v.innerHTML = '<p>Loading…</p>';
    const ent = need(await fetchAll(() => from('entries', 'jr_type,jr_id,row_nb,type_name,entry_date,description,debit_usd,credit_usd').eq('account_id', id).order('entry_date').order('jr_type').order('jr_id').order('row_nb')));
    const inv = need(await fetchAll(() => from('invoices', 'inv_type,inv_id').eq('account_id', id).order('inv_type').order('inv_id')));
    if (my !== seq) return;
    const has = new Set(inv.map(i => i.inv_type + ':' + i.inv_id));
    // the statement always ends on the POS balance; anything not explained by movements shows as an opening balance
    let run = r2(Number(c.balance_usd) - ent.reduce((t, e) => t + Number(e.debit_usd) - Number(e.credit_usd), 0)); const open0 = run;
    cur = { c, open0, rows: ent.map(e => { run += Number(e.debit_usd) - Number(e.credit_usd); return { ...e, run, inv: has.has(e.jr_type + ':' + e.jr_id) }; }) };
    v.innerHTML = `<div class="row"><button id="back">← ${sup(c) ? 'Suppliers' : 'Clients'}</button><h2 class="grow" dir="auto">${esc(c.name)}</h2><div class="r"><div class="hint">${side(c.balance_usd)}</div><b style="font-size:21px">${bal(c.balance_usd)}</b></div></div><p class="hint" dir="auto">${esc([c.phone, c.address].filter(Boolean).join(' · '))}</p>${(p => p.since ? `<p><b>${sup(c) ? 'We owe since' : 'Owes since'} ${day(p.since)}</b> (${p.n} unpaid or part-paid ${p.n === 1 ? 'entry' : 'entries'}). <span class="hint">Payments are counted against the oldest invoices first.</span></p>` : '')(position(c))}<div class="row"><label class="f">From <input id="sFrom" type="date"></label><label class="f">To <input id="sTo" type="date"></label></div><div class="row" id="sExp" style="margin:10px 0">${buttons(true)}</div><div class="scroll" id="sList"></div>`;
    $('back').onclick = () => show('clients'); $('sFrom').onchange = $('sTo').onchange = drawStatement; wire($('sExp'), statementDoc); drawStatement(); scrollTo(0, 0);
  }
  function range() {
    const a = $('sFrom').value, b = $('sTo').value, d = e => String(e.entry_date).slice(0, 10), before = a ? cur.rows.filter(e => d(e) < a) : [];
    const rows = cur.rows.filter(e => (!a || d(e) >= a) && (!b || d(e) <= b)), open = before.length ? before[before.length - 1].run : cur.open0;
    return { a, b, rows, open, end: rows.length ? rows[rows.length - 1].run : open };
  }
  const what = e => e.type_name + (e.description && e.description !== e.type_name ? ' — ' + e.description : '');
  function drawStatement() {
    const x = range(); $('sList').innerHTML = `<table><thead><tr><th>Date</th><th>Details</th><th class="r">Debit</th><th class="r">Credit</th><th class="r">Balance</th></tr></thead><tbody>${x.open ? `<tr><td></td><td>Opening balance</td><td></td><td></td><td class="r">${usd(x.open)}</td></tr>` : ''}${x.rows.map(e => `<tr ${e.inv ? `data-k="${esc(e.jr_type)}:${e.jr_id}" tabindex="0"` : ''}><td class="nowrap">${day(e.entry_date)}</td><td dir="auto">${esc(what(e))}${e.inv ? ' <span class="hint">🧾 open</span>' : ''}</td><td class="r">${Number(e.debit_usd) ? usd(e.debit_usd) : ''}</td><td class="r">${Number(e.credit_usd) ? usd(e.credit_usd) : ''}</td><td class="r">${usd(e.run)}</td></tr>`).join('')}</tbody></table>${x.rows.length ? '' : '<p class="hint">No movements in these dates.</p>'}`;
  }
  function statementDoc() {
    const x = range(), s = k => x.rows.reduce((t, e) => t + Number(e[k]), 0);
    return { title: 'Statement of account', name: file(`Statement ${cur.c.name} ${iso(new Date())}`), sub: [cur.c.name, cur.c.phone, `${x.a ? day(x.a) : 'Start'} – ${x.b ? day(x.b) : day(iso(new Date()))}`].filter(Boolean), cols: [['Date'], ['Details'], ['Debit', 1], ['Credit', 1], ['Balance', 1]],
      rows: [...(x.open ? [['', 'Opening balance', '', '', r2(x.open)]] : []), ...x.rows.map(e => [day(e.entry_date), what(e), Number(e.debit_usd) || '', Number(e.credit_usd) || '', r2(e.run)])], totals: [['Total debit', s('debit_usd')], ['Total credit', s('credit_usd')], [sup(cur.c) ? (x.end < 0 ? 'We owe' : 'Balance in our favour') : x.end < 0 ? 'Balance in client’s favour' : 'Balance due', Math.abs(x.end)]] };
  }

  /* ---------- invoices ---------- */
  // every invoice of every year is loaded once, then searched on the page
  const COLS = 'book,inv_type,inv_id,type_name,number,inv_date,account_id,client_name,total_usd'; let shown = 0, invKind = 'c';
  const mine = i => sup(i) === (invKind === 's'); // client invoices and supplier invoices are two separate lists
  function setSide(k) { if (k !== invKind) { $('iq').value = $('iFrom').value = $('iTo').value = ''; $('iYear').value = $('iType').value = ''; } invKind = k; $('iq').placeholder = `${k === 's' ? 'Supplier' : 'Client'} name or invoice number`; if (invs) fillFilters(); }
  function fillFilters() {
    const opt = (id, all, v) => { const old = $(id).value; $(id).innerHTML = `<option value="">${all}</option>` + v.map(x => `<option value="${esc(x[0])}">${esc(x[1])}</option>`).join(''); $(id).value = old; if ($(id).selectedIndex < 0) $(id).value = ''; }, n = {}, t = {};
    invs.filter(mine).forEach(i => { const y = D(i.inv_date).slice(0, 4); n[y] = (n[y] || 0) + 1; t[i.inv_type] = i.type_name || i.inv_type; });
    opt('iYear', 'All years', Object.keys(n).sort().reverse().map(y => [y, `${y} (${n[y]})`])); opt('iType', 'All types', Object.entries(t));
  }
  async function loadInvoices() {
    if (invs) return drawInvoices();
    const my = ++seq; $('iInfo').textContent = 'Loading all invoices…'; $('iInfo').className = 'hint';
    try {
      const d = need(await fetchAll(() => sb.from('mc_saas_ledger_invoices').select(COLS).eq('business_id', biz.id).order('inv_date', { ascending: false }).order('book', { ascending: false }).order('inv_type').order('inv_id', { ascending: false })));
      const seen = new Set(); invs = d.filter(i => { const k = i.inv_type + ':' + i.inv_id + ':' + i.inv_date; return !seen.has(k) && seen.add(k); }); // a new year's file can repeat old invoices
      fillFilters();
      if (my === seq) drawInvoices();
    } catch (x) { if (my === seq) { $('iInfo').textContent = x.message; $('iInfo').className = 'err'; } }
  }
  function shownInvoices() {
    const s = $('iq').value.trim().toLowerCase(), a = $('iFrom').value, b = $('iTo').value, y = $('iYear').value, t = $('iType').value;
    return (invs || []).filter(i => { const d = D(i.inv_date); return mine(i) && (!y || d.startsWith(y)) && (!t || i.inv_type === t) && (!a || d >= a) && (!b || d <= b) && (!s || i.client_name.toLowerCase().includes(s) || i.number.toLowerCase() === s || String(i.inv_id) === s || (i.inv_type + '-' + i.inv_id).toLowerCase() === s); });
  }
  const invRow = i => `<tr data-k="${esc(i.inv_type)}:${i.inv_id}:${esc(i.book)}" tabindex="0"><td class="nowrap">${day(i.inv_date)}</td><td class="nowrap">${esc(no(i))}</td><td dir="auto"><b>${esc(i.client_name || '—')}</b></td><td dir="auto">${esc(i.type_name)}</td><td class="r">${usd(i.total_usd)}</td></tr>`;
  let list = [];
  function drawInvoices() {
    list = shownInvoices(); shown = 0; const s = invKind === 's', main = list.filter(i => i.inv_type === (s ? 'A' : 'B')), n = invs.filter(mine).length;
    $('iInfo').className = 'hint'; $('iInfo').textContent = `${list.length.toLocaleString('en-US')} of ${n.toLocaleString('en-US')} documents · ${main.length.toLocaleString('en-US')} ${s ? 'purchase' : 'sales'} invoices = ${usd(main.reduce((t, i) => t + Number(i.total_usd), 0))}`;
    $('iList').innerHTML = list.length ? '<table><thead><tr><th>Date</th><th>No.</th><th>' + (s ? 'Supplier' : 'Client') + '</th><th>Type</th><th class="r">Total</th></tr></thead><tbody id="iBody"></tbody></table>' : `<p class="hint">${s && !n ? 'No supplier invoices have arrived yet. Run the new Install-Clients file once on the POS computer.' : 'No invoices match.'}</p>`; more();
  }
  // rows are added while scrolling so a long list stays fast on a phone
  function more() { const b = $('iBody'); if (!b || shown >= list.length) return; b.insertAdjacentHTML('beforeend', list.slice(shown, shown += 300).map(invRow).join('')); }
  addEventListener('scroll', () => { if (view === 'invoices' && innerHeight + scrollY > document.documentElement.scrollHeight - 1500) more(); }, { passive: true });
  const invoicesDoc = () => { const l = shownInvoices(), t = {}; l.forEach(i => { t[i.type_name] = (t[i.type_name] || 0) + Number(i.total_usd); }); const ds = l.map(i => D(i.inv_date));
    const w = invKind === 's' ? 'Supplier invoices' : 'Client invoices'; return { title: w, name: file(`${w} ${$('iq').value.trim()} ${$('iYear').value || iso(new Date())}`), sub: [$('iq').value.trim(), l.length ? `${day(ds[ds.length - 1])} – ${day(ds[0])}` : '', `${l.length} documents`].filter(Boolean), cols: [['Date'], ['No.'], [invKind === 's' ? 'Supplier' : 'Client'], ['Type'], ['Total', 1]], rows: l.map(i => [day(i.inv_date), no(i), i.client_name, i.type_name, r2(i.total_usd)]), totals: Object.entries(t) }; };
  async function openInvoice(k) {
    const [t, id, bk] = k.split(':'), dlg = $('dlg'); dlg.innerHTML = '<p>Loading…</p>'; dlg.showModal();
    try {
      const i = need(await sb.from('mc_saas_ledger_invoices').select('*').eq('business_id', biz.id).eq('book', bk || book).eq('inv_type', t).eq('inv_id', id).single());
      const disc = i.lines.some(l => r2(l.d)); // a discount column only when a line has one
      const d = { title: i.type_name || 'Invoice', name: file(`Invoice ${no(i)} ${i.client_name}`), sub: [`No. ${no(i)}`, day(i.inv_date), i.client_name, i.remarks].filter(Boolean), cols: [['Item'], ['Unit'], ['Qty'], ['Price', 1], ...(disc ? [['Disc.']] : []), ['Total', 1]], rows: i.lines.map(l => [l.n, l.u, String(r2(l.q)), l.p, ...(disc ? [r2(l.d) ? r2(l.d) + '%' : ''] : []), l.t]),
        totals: [...(r2(i.discount_usd) || r2(i.vat_usd) ? [['Subtotal', i.subtotal_usd]] : []), ...(r2(i.discount_usd) ? [['Discount', -i.discount_usd]] : []), ...(r2(i.vat_usd) ? [['VAT', i.vat_usd]] : []), ['Total', i.total_usd]] };
      dlg.innerHTML = `<div class="row"><div class="grow"><h2 dir="auto">${esc(i.client_name || '—')}</h2><div class="hint" dir="auto">${esc(i.type_name)} · No. ${esc(no(i))} · ${day(i.inv_date)}</div></div><button data-close>Close</button></div>${i.remarks ? `<p dir="auto">${esc(i.remarks)}</p>` : ''}<div class="row" id="dExp" style="margin:12px 0">${buttons(true)}</div><div class="scroll"><table><thead><tr>${d.cols.map(c => `<th class="${c[1] || c[0] === 'Qty' || c[0] === 'Disc.' ? 'r' : ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${d.rows.map(r => `<tr><td dir="auto">${esc(r[0])}</td><td>${esc(r[1])}</td><td class="r">${esc(r[2])}</td><td class="r">${usd(r[3])}</td>${disc ? `<td class="r">${esc(r[4])}</td>` : ''}<td class="r">${usd(r[r.length - 1])}</td></tr>`).join('')}${d.totals.map(x => `<tr><td colspan="${disc ? 5 : 4}" class="r">${x[0]}</td><td class="r"><b>${usd(x[1])}</b></td></tr>`).join('')}</tbody></table></div>`;
      wire($('dExp'), () => d);
    } catch (x) { dlg.innerHTML = `<p class="err">${esc(x.message)}</p><button data-close>Close</button>`; }
  }

  /* ---------- sales report: value and quantity of every item (sales minus returns) ---------- */
  let sold = null, soldP = null;
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const mName = m => MON[Number(m.slice(5)) - 1] + ' ' + m.slice(0, 4), qn = n => r2(n).toLocaleString('en-US');
  // each unit is counted alone (boxes are never added to pieces)
  const qty = u => Object.entries(u).filter(x => r2(x[1].q)).sort((a, b) => b[1].t - a[1].t).map(([k, x]) => `<span class="nowrap">${qn(x.q)} ${esc(k)}</span>`).join(' + ') || '0';
  const add = (u, l) => { const x = u[l.u] || (u[l.u] = { q: 0, t: 0 }); x.q += l.q; x.t += l.t; };
  const loadSold = () => soldP || (soldP = (async () => {
    const d = need(await fetchAll(() => sb.from('mc_saas_ledger_invoices').select('book,inv_type,inv_id,inv_date,client_name,subtotal_usd,total_usd,lines').eq('business_id', biz.id).in('inv_type', ['B', 'D']).order('book', { ascending: false }).order('inv_type').order('inv_id')));
    const seen = new Set();
    sold = d.filter(i => { const k = i.inv_type + ':' + i.inv_id + ':' + i.inv_date; return !seen.has(k) && seen.add(k); }).map(i => ({ d: D(i.inv_date), type: i.inv_type, client: i.client_name, sub: Number(i.subtotal_usd), total: Number(i.total_usd),
      // the POS copy keeps quantities without a sign: what came back has a negative amount
      lines: i.lines.map(l => { const t = Number(l.t) || 0, back = t < 0 || (!t && i.inv_type === 'D'); return { n: String(l.n).trim() || '—', u: String(l.u).trim().toUpperCase(), q: (Number(l.q) || 0) * (back ? -1 : 1), t }; }) }));
    const ys = [...new Set(sold.map(i => i.d.slice(0, 4)))].sort().reverse(); $('rYear').innerHTML = ys.map(y => `<option>${y}</option>`).join('');
  })().catch(x => { soldP = null; throw x; }));
  function report() {
    const y = $('rYear').value, a = $('rFrom').value, b = $('rTo').value, inv = sold.filter(i => a || b ? (!a || i.d >= a) && (!b || i.d <= b) : i.d.startsWith(y));
    const items = new Map(), months = {}, sum = t => inv.filter(i => i.type === t).reduce((s, i) => s + i.total, 0);
    inv.forEach(i => { const m = months[i.d.slice(0, 7)] || (months[i.d.slice(0, 7)] = { n: 0, t: 0 }); m.t += i.total; if (i.type === 'B') m.n++;
      i.lines.forEach(l => { let x = items.get(l.n); if (!x) items.set(l.n, x = { n: l.n, t: 0, units: {} }); x.t += l.t; add(x.units, l); }); });
    return { inv, items: [...items.values()], months, sales: sum('B'), back: sum('D'), nB: inv.filter(i => i.type === 'B').length, nD: inv.filter(i => i.type === 'D').length, disc: inv.reduce((s, i) => s + i.total - i.sub, 0), label: a || b ? `${a ? day(a) : 'Start'} – ${b ? day(b) : day(iso(new Date()))}` : 'Year ' + y };
  }
  function shownItems(r) {
    const s = $('rq').value.trim().toLowerCase(), by = $('rSort').value, top = x => Math.max(...Object.values(x.units).map(u => u.q));
    return r.items.filter(x => !s || s.split(/\s+/).every(w => x.n.toLowerCase().includes(w))).sort((a, b) => by === 'name' ? a.n.localeCompare(b.n) : by === 'qty' ? top(b) - top(a) : b.t - a.t);
  }
  const monthRows = (months, cells) => { const max = Math.max(1, ...Object.values(months).map(m => m.t)); return Object.keys(months).sort().map(m => `<tr><td class="nowrap">${mName(m)}</td>${cells(months[m])}<td style="width:35%"><div class="bar" style="width:${Math.max(0, months[m].t / max * 100)}%"></div></td><td class="r">${usd(months[m].t)}</td></tr>`).join(''); };
  let rep = null, repList = [], repShown = 0;
  async function openReport() {
    const my = ++seq; if (!sold) { $('rInfo').className = 'hint'; $('rInfo').textContent = 'Loading all sales…'; }
    try { await loadSold(); if (my === seq) drawReport(); } catch (x) { $('rInfo').textContent = x.message; $('rInfo').className = 'err'; }
  }
  function drawReport() {
    if (!sold) return; rep = report(); $('rInfo').className = 'hint'; $('rYear').disabled = !!($('rFrom').value || $('rTo').value);
    $('rInfo').textContent = `${rep.label}. Sales invoices minus returns. Quotations and orders are not counted.`;
    $('rNet').textContent = usd(rep.sales + rep.back); $('rNetN').textContent = 'Net sales'; $('rSales').textContent = usd(rep.sales); $('rSalesN').textContent = `${rep.nB.toLocaleString('en-US')} sales invoices`; $('rRet').textContent = usd(rep.back); $('rRetN').textContent = `${rep.nD} returns`; $('rItems').textContent = rep.items.length.toLocaleString('en-US');
    $('rMonths').innerHTML = `<table><thead><tr><th>Month</th><th class="r">Invoices</th><th></th><th class="r">Net sales</th></tr></thead><tbody>${monthRows(rep.months, m => `<td class="r">${m.n}</td>`)}</tbody></table>`; drawItems();
  }
  function drawItems() {
    if (!rep) return; repList = shownItems(rep); repShown = 0;
    $('rCount').textContent = `${repList.length.toLocaleString('en-US')} items = ${usd(repList.reduce((s, x) => s + x.t, 0))}${r2(rep.disc) && repList.length === rep.items.length ? ` · invoice discounts ${usd(rep.disc)}` : ''}`;
    $('rList').innerHTML = repList.length ? '<table><thead><tr><th>Item</th><th class="r">Quantity</th><th class="r">Value</th></tr></thead><tbody id="rBody"></tbody></table>' : '<p class="hint">No items match.</p>'; moreItems();
  }
  function moreItems() { const b = $('rBody'); if (!b || repShown >= repList.length) return; b.insertAdjacentHTML('beforeend', repList.slice(repShown, repShown += 200).map(x => `<tr data-k="${esc(x.n)}" tabindex="0"><td dir="auto"><b>${esc(x.n)}</b></td><td class="r" style="white-space:normal">${qty(x.units)}</td><td class="r">${usd(x.t)}</td></tr>`).join('')); }
  addEventListener('scroll', () => { if (view === 'report' && innerHeight + scrollY > document.documentElement.scrollHeight - 1500) moreItems(); }, { passive: true });
  function openItem(n) {
    const x = rep.items.find(i => i.n === n), months = {}, who = new Map(), dlg = $('dlg'); if (!x) return;
    rep.inv.forEach(i => i.lines.forEach(l => { if (l.n !== n) return; const k = i.d.slice(0, 7), m = months[k] || (months[k] = { t: 0, units: {} }); m.t += l.t; add(m.units, l); const c = i.client || '—', w = who.get(c) || { t: 0, units: {} }; w.t += l.t; add(w.units, l); who.set(c, w); }));
    const top = [...who].sort((a, b) => b[1].t - a[1].t);
    dlg.innerHTML = `<div class="row"><div class="grow"><h2 dir="auto">${esc(n)}</h2><div class="hint">${esc(rep.label)}</div></div><button data-close>Close</button></div><p><b>${qty(x.units)}</b> = <b>${usd(x.t)}</b></p><div class="scroll"><table><thead><tr><th>Month</th><th class="r">Quantity</th><th></th><th class="r">Value</th></tr></thead><tbody>${monthRows(months, m => `<td class="r" style="white-space:normal">${qty(m.units)}</td>`)}</tbody></table></div><h3 style="margin-top:16px">${top.length > 20 ? `Top 20 of ${top.length} clients` : 'Clients'}</h3><div class="scroll"><table><tbody>${top.slice(0, 20).map(([c, w]) => `<tr><td dir="auto">${esc(c)}</td><td class="r" style="white-space:normal">${qty(w.units)}</td><td class="r">${usd(w.t)}</td></tr>`).join('')}</tbody></table></div>`; dlg.showModal(); dlg.scrollTop = 0;
  }
  // one row per item and unit, so quantities can be added up in Excel
  const reportDoc = () => { if (!rep) throw Error('Still loading. Try again in a moment.'); const l = shownItems(rep), all = l.length === rep.items.length, s = $('rq').value.trim(), t = l.reduce((a, x) => a + x.t, 0);
    return { title: 'Sales by item', name: file(`Sales by item ${s} ${rep.label}`), sub: [rep.label, s, `${l.length} items, sales minus returns`].filter(Boolean), cols: [['Item'], ['Unit'], ['Quantity'], ['Value', 1]], rows: l.flatMap(x => Object.entries(x.units).sort((a, b) => b[1].t - a[1].t).map(([u, v]) => [x.n, u, r2(v.q), r2(v.t)])), totals: [['Items total', t], ...(all && r2(rep.disc) ? [['Invoice discounts', rep.disc]] : []), ...(all ? [['Net sales', rep.sales + rep.back]] : [])] }; };

  /* ---------- page ---------- */
  function show(v) { view = v; $('vClients').hidden = v !== 'clients'; $('vClient').hidden = v !== 'client'; $('vInvoices').hidden = v !== 'invoices'; $('vReport').hidden = v !== 'report'; document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === (v === 'report' ? v : v === 'invoices' ? (invKind === 's' ? 'purchases' : v) : kind === 's' ? 'suppliers' : 'clients'))); }
  const fail = x => { $('gate').hidden = false; $('gateMsg').textContent = x.message; $('gateMsg').className = 'err'; };
  async function loadBook() { moves = null; all = need(await fetchAll(() => from('accounts', 'account_id,name,phone,address,balance_usd,last_invoice_at,last_payment_at').order('account_id'))); document.querySelectorAll('[data-view=suppliers],[data-view=purchases]').forEach(b => { b.hidden = !all.some(sup); }); setKind(kind); loadMoves().catch(x => { $('cInfo').textContent = x.message; }); }
  const onRow = fn => e => { if (e.type === 'keydown' && e.key !== 'Enter') return; const r = e.target.closest('tr[data-k]'); if (r) Promise.resolve(fn(r.dataset.k)).catch(fail); };
  async function init() {
    const s = (await sb.auth.getSession()).data.session; if (!s) { $('gateMsg').innerHTML = 'Please sign in first. <a class="btn" href="admin.html">Sign in</a>'; return; }
    const m = need(await sb.from('mc_saas_members').select('business_id').eq('user_id', s.user.id).limit(1).maybeSingle()); if (!m) throw Error('No business is assigned to this account.');
    biz = need(await sb.from('mc_saas_businesses').select('id,company_name,logo_url').eq('id', m.business_id).single());
    const st = need(await sb.from('mc_saas_ledger_state').select('enabled,latest_book,last_sync_at').eq('business_id', biz.id).maybeSingle());
    if (!st || !st.enabled || !st.latest_book) throw Error('Client accounts are not connected for this shop yet.');
    book = st.latest_book; $('brand').textContent = biz.company_name + ' · Clients & invoices'; const old = Date.now() - new Date(st.last_sync_at) > 864e5; $('synced').textContent = (old ? '⚠️ Not updated for more than a day. Last update: ' : 'Last update: ') + new Date(st.last_sync_at).toLocaleString('en-GB');
    const y = Number((book.match(/20\d\d/) || [])[0]), found = []; for (let i = -1; y && i < 5; i++) { const b = book.replace(/20\d\d/, y - i), r = await sb.from('mc_saas_ledger_accounts').select('book').eq('business_id', biz.id).eq('book', b).limit(1); if (r.data && r.data.length) found.push(b); else if (i >= 0) break; }
    if (found.length > 1) { $('book').hidden = false; $('book').innerHTML = found.map(b => `<option value="${esc(b)}">${esc(b.replace(/\D/g, ''))}</option>`).join(''); $('book').value = book; $('book').onchange = async () => { book = $('book').value; show('clients'); await loadBook().catch(fail); }; }
    await loadBook(); $('gate').hidden = true; $('app').hidden = false;
  }
  document.querySelectorAll('[data-exp]').forEach(el => { el.innerHTML = buttons(false); wire(el, { clients: clientsDoc, invoices: invoicesDoc, report: reportDoc }[el.dataset.exp]); });
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { ++seq; if (b.dataset.view === 'report') { show('report'); openReport(); return; } const t = b.dataset.view, inv = t === 'invoices' || t === 'purchases'; if (inv) setSide(t === 'purchases' ? 's' : 'c'); else setKind(t === 'suppliers' ? 's' : 'c'); show(inv ? 'invoices' : 'clients'); if (inv) loadInvoices(); });
  $('cq').oninput = $('cf').onchange = $('cs').onchange = $('cAt').onchange = drawClients; let tm; $('iq').oninput = () => { clearTimeout(tm); tm = setTimeout(loadInvoices, 200); }; $('iFrom').onchange = $('iTo').onchange = $('iYear').onchange = $('iType').onchange = loadInvoices;
  $('cList').onclick = $('cList').onkeydown = onRow(openClient); $('iList').onclick = $('iList').onkeydown = onRow(openInvoice); $('vClient').addEventListener('click', onRow(openInvoice)); $('vClient').addEventListener('keydown', onRow(openInvoice));
  $('rYear').onchange = $('rFrom').onchange = $('rTo').onchange = drawReport; $('rSort').onchange = drawItems; let rt; $('rq').oninput = () => { clearTimeout(rt); rt = setTimeout(drawItems, 200); }; $('rList').onclick = $('rList').onkeydown = onRow(openItem);
  $('dlg').onclick = e => { if (e.target.closest('[data-close]') || e.target === $('dlg')) $('dlg').close(); };
  init().catch(fail);
})();
