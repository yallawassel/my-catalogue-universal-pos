/* Raffi — client accounts & invoice history, read-only copy from the shop's own POS (tables: sql/V52_CLIENT_LEDGER.sql). */
(() => {
  const { sb, esc, fetchAll } = MC, $ = id => document.getElementById(id);
  let biz, book, clients = [], view = 'clients', cur = null, invs = [], seq = 0;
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

  /* ---------- clients ---------- */
  function shownClients() {
    const q = $('cq').value.trim().toLowerCase(), dq = q.replace(/\D/g, ''), f = $('cf').value, s = $('cs').value;
    return clients.filter(c => { const b = r2(c.balance_usd); return (f === 'all' || (f === 'owes' ? b > 0 : f === 'credit' ? b < 0 : b === 0)) && (!q || c.name.toLowerCase().includes(q) || (dq.length > 2 && c.phone.replace(/\D/g, '').includes(dq))); })
      .sort((a, b) => s === 'name' ? a.name.localeCompare(b.name) : s === 'pay' ? String(a.last_payment_at || '').localeCompare(String(b.last_payment_at || '')) || b.balance_usd - a.balance_usd : b.balance_usd - a.balance_usd);
  }
  function drawClients() {
    const list = shownClients(), pos = list.filter(c => r2(c.balance_usd) > 0), neg = list.filter(c => r2(c.balance_usd) < 0), sum = a => a.reduce((t, c) => t + Number(c.balance_usd), 0);
    $('tOwes').textContent = usd(sum(pos)); $('nOwes').textContent = `${pos.length} clients owe us`; $('tCred').textContent = usd(-sum(neg)); $('nCred').textContent = `We owe ${neg.length} clients`; $('tNet').textContent = usd(sum(list));
    $('cList').innerHTML = list.length ? `<table><thead><tr><th>Client</th><th>Last invoice</th><th>Last payment</th><th></th><th class="r">Balance</th></tr></thead><tbody>${list.slice(0, 400).map(c => `<tr data-k="${esc(c.account_id)}" tabindex="0"><td dir="auto"><b>${esc(c.name)}</b>${c.phone ? `<div class="hint" dir="ltr" style="text-align:start">${esc(c.phone)}</div>` : ''}</td><td class="nowrap">${day(c.last_invoice_at)}</td><td class="nowrap">${day(c.last_payment_at)}</td><td class="nowrap">${side(c.balance_usd)}</td><td class="r">${bal(c.balance_usd)}</td></tr>`).join('')}</tbody></table>${list.length > 400 ? `<p class="hint">Showing 400 of ${list.length}. Search to narrow the list; exports include all of them.</p>` : ''}` : '<p class="hint">No clients match.</p>';
  }
  const clientsDoc = () => { const l = shownClients(), s = (f) => l.filter(c => f(r2(c.balance_usd))).reduce((t, c) => t + Number(c.balance_usd), 0);
    return { title: 'Client balances', name: file(`Client balances ${iso(new Date())}`), sub: [`${$('cf').selectedOptions[0].text} · ${l.length} clients`, day(iso(new Date()))], cols: [['Client'], ['Phone'], ['Last invoice'], ['Last payment'], ['Status'], ['Balance', 1]], rows: l.map(c => [c.name, c.phone, day(c.last_invoice_at), day(c.last_payment_at), side(c.balance_usd), r2(Math.abs(c.balance_usd))]), totals: [['They owe us', s(b => b > 0)], ['We owe them', -s(b => b < 0)], ['Net', s(() => true)]] }; };

  async function openClient(id) {
    const my = ++seq, c = clients.find(x => x.account_id === id), v = $('vClient'); show('client'); v.innerHTML = '<p>Loading…</p>';
    const ent = need(await fetchAll(() => from('entries', 'jr_type,jr_id,row_nb,type_name,entry_date,description,debit_usd,credit_usd').eq('account_id', id).order('entry_date').order('jr_type').order('jr_id').order('row_nb')));
    const inv = need(await fetchAll(() => from('invoices', 'inv_type,inv_id').eq('account_id', id).order('inv_type').order('inv_id')));
    if (my !== seq) return;
    const has = new Set(inv.map(i => i.inv_type + ':' + i.inv_id));
    // the statement always ends on the POS balance; anything not explained by movements shows as an opening balance
    let run = r2(Number(c.balance_usd) - ent.reduce((t, e) => t + Number(e.debit_usd) - Number(e.credit_usd), 0)); const open0 = run;
    cur = { c, open0, rows: ent.map(e => { run += Number(e.debit_usd) - Number(e.credit_usd); return { ...e, run, inv: has.has(e.jr_type + ':' + e.jr_id) }; }) };
    v.innerHTML = `<div class="row"><button id="back">← Clients</button><h2 class="grow" dir="auto">${esc(c.name)}</h2><div class="r"><div class="hint">${side(c.balance_usd)}</div><b style="font-size:21px">${bal(c.balance_usd)}</b></div></div><p class="hint" dir="auto">${esc([c.phone, c.address].filter(Boolean).join(' · '))}</p><div class="row"><label class="f">From <input id="sFrom" type="date"></label><label class="f">To <input id="sTo" type="date"></label></div><div class="row" id="sExp" style="margin:10px 0">${buttons(true)}</div><div class="scroll" id="sList"></div>`;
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
      rows: [...(x.open ? [['', 'Opening balance', '', '', r2(x.open)]] : []), ...x.rows.map(e => [day(e.entry_date), what(e), Number(e.debit_usd) || '', Number(e.credit_usd) || '', r2(e.run)])], totals: [['Total debit', s('debit_usd')], ['Total credit', s('credit_usd')], [x.end < 0 ? 'Balance in client’s favour' : 'Balance due', Math.abs(x.end)]] };
  }

  /* ---------- invoices ---------- */
  const COLS = 'inv_type,inv_id,type_name,number,inv_date,client_name,total_usd';
  function invQuery() {
    let q = from('invoices', COLS); const s = $('iq').value.trim().replace(/[,()"\\%*]/g, ' ').trim(), a = $('iFrom').value, b = $('iTo').value;
    if (s) { const m = s.match(/^(?:([A-Za-z]+)-)?(\d+)$/); q = m ? q.or(`inv_id.eq.${m[2]},number.eq.${m[2]},client_name.ilike.*${s}*`) : q.ilike('client_name', `%${s}%`); if (m && m[1]) q = q.eq('inv_type', m[1].toUpperCase()); }
    if (a) q = q.gte('inv_date', a); if (b) q = q.lte('inv_date', b + 'T23:59:59');
    return q.order('inv_date', { ascending: false }).order('inv_type').order('inv_id', { ascending: false });
  }
  async function loadInvoices() {
    const my = ++seq; $('iInfo').textContent = 'Loading…'; $('iInfo').className = 'hint';
    try { const d = need(await invQuery().limit(200)); if (my !== seq) return; invs = d;
      $('iInfo').textContent = d.length === 200 ? 'Showing the latest 200. Use a name or dates to narrow it; exports include every match.' : `${d.length} invoices`;
      $('iList').innerHTML = d.length ? `<table><thead><tr><th>Date</th><th>No.</th><th>Client</th><th>Type</th><th class="r">Total</th></tr></thead><tbody>${d.map(i => `<tr data-k="${esc(i.inv_type)}:${i.inv_id}" tabindex="0"><td class="nowrap">${day(i.inv_date)}</td><td class="nowrap">${esc(no(i))}</td><td dir="auto"><b>${esc(i.client_name || '—')}</b></td><td dir="auto">${esc(i.type_name)}</td><td class="r">${usd(i.total_usd)}</td></tr>`).join('')}</tbody></table>` : '<p class="hint">No invoices match.</p>';
    } catch (x) { if (my === seq) { $('iInfo').textContent = x.message; $('iInfo').className = 'err'; } }
  }
  const invoicesDoc = async () => { const l = need(await fetchAll(invQuery)), t = {}; l.forEach(i => { t[i.type_name] = (t[i.type_name] || 0) + Number(i.total_usd); });
    return { title: 'Invoices', name: file(`Invoices ${iso(new Date())}`), sub: [$('iq').value.trim(), `${$('iFrom').value ? day($('iFrom').value) : 'Start'} – ${day($('iTo').value || iso(new Date()))}`, `${l.length} invoices`].filter(Boolean), cols: [['Date'], ['No.'], ['Client'], ['Type'], ['Total', 1]], rows: l.map(i => [day(i.inv_date), no(i), i.client_name, i.type_name, r2(i.total_usd)]), totals: Object.entries(t) }; };
  async function openInvoice(k) {
    const [t, id] = k.split(':'), dlg = $('dlg'); dlg.innerHTML = '<p>Loading…</p>'; dlg.showModal();
    try {
      const i = need(await from('invoices', '*').eq('inv_type', t).eq('inv_id', id).single());
      const d = { title: i.type_name || 'Invoice', name: file(`Invoice ${no(i)} ${i.client_name}`), sub: [`No. ${no(i)}`, day(i.inv_date), i.client_name, i.remarks].filter(Boolean), cols: [['Item'], ['Unit'], ['Qty'], ['Price', 1], ['Total', 1]], rows: i.lines.map(l => [l.n, l.u, String(r2(l.q)), l.p, l.t]),
        totals: [...(r2(i.discount_usd) || r2(i.vat_usd) ? [['Subtotal', i.subtotal_usd]] : []), ...(r2(i.discount_usd) ? [['Discount', -i.discount_usd]] : []), ...(r2(i.vat_usd) ? [['VAT', i.vat_usd]] : []), ['Total', i.total_usd]] };
      dlg.innerHTML = `<div class="row"><div class="grow"><h2 dir="auto">${esc(i.client_name || '—')}</h2><div class="hint" dir="auto">${esc(i.type_name)} · No. ${esc(no(i))} · ${day(i.inv_date)}</div></div><button data-close>Close</button></div>${i.remarks ? `<p dir="auto">${esc(i.remarks)}</p>` : ''}<div class="row" id="dExp" style="margin:12px 0">${buttons(true)}</div><div class="scroll"><table><thead><tr>${d.cols.map(c => `<th class="${c[1] || c[0] === 'Qty' ? 'r' : ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${d.rows.map(r => `<tr><td dir="auto">${esc(r[0])}</td><td>${esc(r[1])}</td><td class="r">${esc(r[2])}</td><td class="r">${usd(r[3])}</td><td class="r">${usd(r[4])}</td></tr>`).join('')}${d.totals.map(x => `<tr><td colspan="4" class="r">${x[0]}</td><td class="r"><b>${usd(x[1])}</b></td></tr>`).join('')}</tbody></table></div>`;
      wire($('dExp'), () => d);
    } catch (x) { dlg.innerHTML = `<p class="err">${esc(x.message)}</p><button data-close>Close</button>`; }
  }

  /* ---------- page ---------- */
  function show(v) { view = v; $('vClients').hidden = v !== 'clients'; $('vClient').hidden = v !== 'client'; $('vInvoices').hidden = v !== 'invoices'; document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === (v === 'client' ? 'clients' : v))); }
  const fail = x => { $('gate').hidden = false; $('gateMsg').textContent = x.message; $('gateMsg').className = 'err'; };
  async function loadBook() { clients = need(await fetchAll(() => from('accounts', 'account_id,name,phone,address,balance_usd,last_invoice_at,last_payment_at').order('account_id'))); drawClients(); }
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
  document.querySelectorAll('[data-exp]').forEach(el => { el.innerHTML = buttons(false); wire(el, el.dataset.exp === 'clients' ? clientsDoc : invoicesDoc); });
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { ++seq; show(b.dataset.view); if (b.dataset.view === 'invoices') loadInvoices(); });
  $('cq').oninput = $('cf').onchange = $('cs').onchange = drawClients; let tm; $('iq').oninput = () => { clearTimeout(tm); tm = setTimeout(loadInvoices, 300); }; $('iFrom').onchange = $('iTo').onchange = loadInvoices;
  $('cList').onclick = $('cList').onkeydown = onRow(openClient); $('iList').onclick = $('iList').onkeydown = onRow(openInvoice); $('vClient').addEventListener('click', onRow(openInvoice)); $('vClient').addEventListener('keydown', onRow(openInvoice));
  $('dlg').onclick = e => { if (e.target.closest('[data-close]') || e.target === $('dlg')) $('dlg').close(); };
  init().catch(fail);
})();
