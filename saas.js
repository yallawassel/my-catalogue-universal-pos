/* My Catalogue SaaS shared client. Publishable key only; never put a service-role key here. */
(() => {
  const SUPABASE_URL = 'https://mkodburhxdrvfacytovb.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_FEJP96SGoEETQs_gaWjiqg_5LaRjyPw';
  // A page can ask for a request time limit (the POS does): when the Wi-Fi is up but the internet is not,
  // a request can hang for minutes. After the limit it fails like a network error, so the page works offline.
  const LIMIT = Number(window.MC_FETCH_TIMEOUT) || 0;
  const timedFetch = (input, init = {}) => {
    if (!LIMIT) return fetch(input, init);
    const ac = new AbortController(), outer = init.signal;
    if (outer) { if (outer.aborted) ac.abort(); else outer.addEventListener('abort', () => ac.abort(), { once: true }); }
    let timedOut = false; const t = setTimeout(() => { timedOut = true; ac.abort(); }, LIMIT);
    return fetch(input, { ...init, signal: ac.signal })
      .catch(e => { throw timedOut ? new TypeError('Failed to fetch (network timeout)') : e; })
      .finally(() => clearTimeout(t));
  };
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    global: { fetch: timedFetch },
    // with a time limit the page has its own offline queue, so no silent retries (4 tries × the limit is too long to wait)
    ...(LIMIT ? { db: { retry: false } } : {})
  });
  // Raffi app from Google Play (Trusted Web Activity): it opens admin.html?src=play.
  // Inside that app nothing may be sold for digital use (AI credits, plans), per Google Play payments policy.
  const inPlayApp = (() => { try { const q = new URLSearchParams(location.search); if (q.get('src') === 'play' || String(document.referrer).startsWith('android-app://')) localStorage.setItem('raffi-play', '1'); return localStorage.getItem('raffi-play') === '1'; } catch (_) { return false; } })();
  if (inPlayApp) document.documentElement.classList.add('in-play');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const slugify = v => String(v || '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);
  async function resolveBusiness() {
    const host = location.hostname.toLowerCase().replace(/^www\./,'');
    const platformHosts = ['localhost','127.0.0.1','','myraffi.com'];
    const shop = new URLSearchParams(location.search).get('shop');
    if (!platformHosts.includes(host) && !host.endsWith('.github.io')) {
      const d = await sb.from('mc_saas_custom_domains').select('business_id').eq('domain',host).eq('verified',true).eq('active',true).maybeSingle();
      if (!d.error && d.data?.business_id) {
        const b = await sb.from('mc_saas_businesses').select(PUBLIC_BUSINESS_COLUMNS).eq('id',d.data.business_id).eq('is_published',true).maybeSingle();
        if (!b.error && b.data) return b.data;
      }
    }
    if (shop) {
      const b = await sb.from('mc_saas_businesses').select(PUBLIC_BUSINESS_COLUMNS).eq('slug',slugify(shop)).eq('is_published',true).maybeSingle();
      if (!b.error && b.data) return b.data;
      // renamed shop: old link → new link
      try { const r = await sb.rpc('mc_saas_slug_redirect', { p_slug: slugify(shop) });
        if (!r.error && r.data) { const u = new URL(location.href); u.searchParams.set('shop', r.data); history.replaceState(history.state, '', u.href);
          const nb = await sb.from('mc_saas_businesses').select(PUBLIC_BUSINESS_COLUMNS).eq('slug', r.data).eq('is_published',true).maybeSingle(); if (!nb.error && nb.data) return nb.data; } } catch (_) {}
    }
    return null;
  }
  // v9: never ask for private business fields (billing notes, owner id) on public pages.
  const PUBLIC_BUSINESS_COLUMNS = 'id,company_name,slug,description,whatsapp,currency,logo_url,primary_color,catalogue_template,is_published,banner_mode,banner_product_ids,banner_video_url,banner_headline,catalogue_enabled,default_language,description_ar,pay_methods,pickup_enabled,pickup_address,order_channels,brand_font,brand_case,hero_title,bg_color,business_type,preorder_settings,btn_color,showcase';
  // v9: Supabase returns at most 1,000 rows per request — load big catalogues page by page.
  async function fetchAll(build, pageSize = 1000) {
    let out = [];
    for (let from = 0; from < 100000; from += pageSize) {
      const r = await build().range(from, from + pageSize - 1);
      if (r.error) return { data: null, error: r.error };
      out = out.concat(r.data || []);
      if (!r.data || r.data.length < pageSize) break;
    }
    return { data: out, error: null };
  }
  // Remove black bars (screenshots / letterboxed photos) around a picture. Returns the area to keep.
  function blackBars(img){
    const W=img.naturalWidth,H=img.naturalHeight,full={x:0,y:0,w:W,h:H};
    try{
      const k=Math.min(1,240/Math.max(W,H)),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));
      const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);
      const d=x.getImageData(0,0,w,h).data,dark=i=>d[i+3]>200&&Math.max(d[i],d[i+1],d[i+2])<28;
      const rowDark=y=>{let n=0;for(let i=0;i<w;i++)if(dark((y*w+i)*4))n++;return n>=w*.97};
      const colDark=(cx,y0,y1)=>{let n=0;for(let y=y0;y<y1;y++)if(dark((y*w+cx)*4))n++;return n>=(y1-y0)*.97};
      let t=0,b=h;while(t<h&&rowDark(t))t++;while(b>t&&rowDark(b-1))b--;
      let l=0,r=w;while(l<w&&colDark(l,t,b))l++;while(r>l&&colDark(r-1,t,b))r--;
      const cw=r-l,ch=b-t;
      if(cw<w*.3||ch<h*.3)return full;                      // mostly dark picture: leave it
      if(cw*ch>w*h*.96)return full;                         // nothing worth trimming
      return {x:Math.round(l/k),y:Math.round(t/k),w:Math.round(cw/k),h:Math.round(ch/k)};
    }catch(_){return full}
  }
  async function optimizeImage(file, maxSize=1200, quality=.84) {
    if (!file || !file.type.startsWith('image/')) throw new Error('Choose an image file.');
    if (file.size > 15*1024*1024) throw new Error('Choose an image smaller than 15 MB.');
    const img = await new Promise((resolve,reject)=>{const i=new Image();const u=URL.createObjectURL(file);i.onload=()=>{URL.revokeObjectURL(u);resolve(i)};i.onerror=()=>{URL.revokeObjectURL(u);reject(new Error('Could not read this image.'))};i.src=u;});
    const crop=blackBars(img);
    const scale=Math.min(1,maxSize/Math.max(crop.w,crop.h));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(crop.w*scale));canvas.height=Math.max(1,Math.round(crop.h*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,crop.x,crop.y,crop.w,crop.h,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
    if (!blob) throw new Error('Image optimization failed in this browser.');
    return new File([blob],(file.name.replace(/\.[^.]+$/,'')||'photo')+'.webp',{type:'image/webp'});
  }
  window.MC = { inPlayApp, fetchAll, PUBLIC_BUSINESS_COLUMNS, url: SUPABASE_URL, publishableKey: SUPABASE_PUBLISHABLE_KEY, sb, esc, slugify, resolveBusiness, optimizeImage, money:(n,c='USD') => { const sym={USD:'$',EUR:'€',LBP:'LBP ',IQD:'IQD ',EGP:'EGP ',SAR:'SAR ',AED:'AED ',JOD:'JOD ',KWD:'KWD ',QAR:'QAR ',BHD:'BHD ',OMR:'OMR ',SYP:'SYP ',MAD:'MAD ',TND:'TND ',DZD:'DZD ',LYD:'LYD '}[c]; const big=['LBP','IQD','SYP'].includes(c); const dec=['KWD','BHD','OMR','JOD','LYD','TND'].includes(c)?3:2; return (sym||((c||'USD')+' '))+Number(n||0).toLocaleString(undefined,{maximumFractionDigits:big?0:dec}); } };
  // v8: turn the #status bar on staff pages into an auto-hiding toast (admin.html has its own).
  document.addEventListener('DOMContentLoaded', () => {
    const st = document.getElementById('status');
    if (!st || document.body.classList.contains('mc-admin')) return;
    let t = null;
    const kick = () => { st.classList.remove('mc-hide'); clearTimeout(t); if (!st.textContent.trim()) return; t = setTimeout(() => st.classList.add('mc-hide'), /err|error/.test(st.className) ? 9000 : 4200); };
    new MutationObserver(kick).observe(st, { childList: true, characterData: true, subtree: true });
    st.addEventListener('click', () => st.classList.add('mc-hide'));
    kick();
  });
})();
