/* dalecampion.com core: data, chrome, lightbox, share, postcard, stamps */
(function(){
'use strict';
const C = window.DC_CONFIG;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PCOLS = 'id,path_display,path_thumb,width,height,title,caption,story,taken_at,lat,lng,hide_location,place,state,camera,tags,favorite,park_id,credit,credit_url,license,is_sample,dominant,created_at,media_kind,path_video,duration_s,section_id';
const ACOLS = 'id,slug,title,subtitle,story,cover_photo_id,visibility,allow_download,start_date,end_date,sort,park_id,is_sample,created_at,updated_at,section_id,pin_lat,pin_lng,country';
const POSTCOLS = 'id,slug,title,excerpt,body_html,cover_photo_id,section_id,album_id,park_id,trip_id,ride_id,custom_ride_id,status,posted_on,published_at,is_sample,created_at,updated_at';
const signedIn = () => { try { return !!localStorage.getItem('sb-ovtjiogivgwplblhqcbu-auth-token'); } catch(e){ return false; } };
const MEDIA = C.url + '/storage/v1/object/public/media/';
const url = p => p ? (/^https?:/.test(p) ? p : MEDIA + p) : '';

async function rest(path, {method='GET', body, headers={}, token}={}){
  const h = Object.assign({apikey: C.anon, Authorization: 'Bearer ' + (token || C.anon)}, headers);
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const r = await fetch(C.url + '/rest/v1/' + path, {method, headers: h, body: body === undefined ? undefined : JSON.stringify(body)});
  if (!r.ok) throw new Error((await r.text()) || r.status);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
async function all(path){ // pages through PostgREST's 1000-row cap
  let out = [], from = 0, step = 1000;
  for(;;){
    const r = await fetch(C.url + '/rest/v1/' + path, {headers:{apikey:C.anon, Authorization:'Bearer '+C.anon, Range:`${from}-${from+step-1}`, 'Range-Unit':'items'}});
    if (!r.ok) throw new Error(await r.text());
    const rows = await r.json(); out = out.concat(rows);
    if (rows.length < step) return out; from += step;
  }
}
const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());
const data = {
  site: () => once('site', () => rest('site?select=title,tagline,about,hero_photo_ids&id=eq.1').then(r => r[0] || {})),
  photos: () => once('photos', () => all(`photos?select=${PCOLS}&order=taken_at.desc.nullslast,created_at.desc`)),
  albums: () => once('albums', () => rest(`albums?select=${ACOLS}&visibility=eq.public&order=start_date.desc.nullslast,sort.asc`)),
  albumPhotos: () => once('ap', () => all('album_photos?select=album_id,photo_id,position&order=position.asc')),
  parks: () => once('parks', () => rest('parks?select=id,code,name,short_name,states,lat,lng,kind,is_custom,website,maps_url&order=name.asc')),
  visits: () => once('visits', () => rest('park_visits?select=id,park_id,visited_on,note,is_sample&order=visited_on.asc')),
  album: async slug => {
    const a = (await rest(`albums?select=${ACOLS}&slug=eq.${encodeURIComponent(slug)}`))[0];
    if (!a) return null;
    const ap = await rest(`album_photos?select=position,photos(${PCOLS})&album_id=eq.${a.id}&order=position.asc`);
    return {album:a, photos: ap.map(x => x.photos).filter(Boolean)};
  },
  trips: () => once('trips', () => rest('trips?select=*&order=start_date.asc.nullslast,created_at.desc')),
  sections: () => once('sections', () => rest('sections?select=*&order=sort.asc,created_at.asc')),
  posts: () => once('posts', () => rest(`posts?select=${POSTCOLS}${signedIn() ? ',share_token' : ''}&order=posted_on.desc,created_at.desc`)),
  post: async slug => (await rest(`posts?select=${POSTCOLS}${signedIn() ? ',share_token' : ''}&slug=eq.${encodeURIComponent(slug)}`))[0] || null,
  albumByToken: async t => { const r = await rest('rpc/album_by_token', {method:'POST', body:{tok:t}}); return r ? {album:r.album, photos:r.photos} : null; }
};

/* formatting */
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function fdate(d, style='long'){
  if (!d) return ''; const x = new Date(typeof d === 'string' && d.length === 10 ? d + 'T12:00:00' : d);
  if (isNaN(x)) return '';
  if (style === 'my') return MONTHS[x.getMonth()] + ' ' + x.getFullYear();
  if (style === 'short') return MONTHS[x.getMonth()].slice(0,3) + ' ' + x.getFullYear();
  return MONTHS[x.getMonth()] + ' ' + x.getDate() + ', ' + x.getFullYear();
}
function frange(a, b){
  if (!a) return ''; if (!b || a === b) return fdate(a);
  const x = new Date(a+'T12:00:00'), y = new Date(b+'T12:00:00');
  if (x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth()) return `${MONTHS[x.getMonth()]} ${x.getDate()}–${y.getDate()}, ${x.getFullYear()}`;
  return fdate(a) + ' – ' + fdate(b);
}
/* park links: official site + Google Maps (Dale can override either per park) */
const gq = p => [p.name, (p.states || '').split(/[,\s]+/)[0]].filter(Boolean).join(', ');
const parkLinks = p => ({site: p.website || '', maps: p.maps_url || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(gq(p))});
const popLinks = (p, {trip=true}={}) => { const L = parkLinks(p); return `<div class="plinks">${L.site ? `<a href="${esc(L.site)}" target="_blank" rel="noopener">Official site ↗</a>` : ''}<a href="${esc(L.maps)}" target="_blank" rel="noopener">Google Maps ↗</a>${trip ? `<a href="trips.html?add=${encodeURIComponent(p.code)}">+ Add to a trip</a>` : ''}</div>`; };
function hash(s){ let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const BLAZES = ['#e8793a','#d9a443','#9cc3cf','#8ea889','#c0573a','#b9a6e0','#e6c27a'];
const blaze = s => BLAZES[hash(s) % BLAZES.length];

/* toast */
let tt; function toast(msg){ let t = $('.toast'); if (!t){ t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role','status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }

/* share */
async function share({title, text, link}){
  link = link || location.href;
  if (navigator.share){ try { await navigator.share({title, text, url: link}); return; } catch(e){ if (e.name === 'AbortError') return; } }
  copy(link);
}
async function copy(link){
  try { await navigator.clipboard.writeText(link); toast('Link copied. Paste it anywhere.'); }
  catch(e){ prompt('Copy this link:', link); }
}

/* passport stamp SVG */
const STAMP_INK = ['#c0573a','#2f5d8a','#3d6b4a','#8a3b5c','#b8741f','#4a4f8f'];
function stamp(park, date, {big=false}={}){
  const h = hash(park.code || park.name), ink = STAMP_INK[h % STAMP_INK.length];
  const nm = (park.short_name || park.name).toUpperCase();
  const kind = park.kind === 'national' ? 'NATIONAL PARK' : park.kind === 'state' ? 'STATE PARK' : 'PARK';
  const id = 'sp' + h.toString(36) + Math.random().toString(36).slice(2,6);
  const d = date ? new Date(date + 'T12:00:00') : null;
  const dl = d ? `${MONTHS[d.getMonth()].slice(0,3).toUpperCase()} ${String(d.getDate()).padStart(2,'0')} ${d.getFullYear()}` : 'NOT YET';
  const shape = h % 3; // 0 circle, 1 double ring w/ stars, 2 octagon
  const fs = nm.length > 16 ? 9.5 : nm.length > 11 ? 11 : 13;
  const peaks = ['M30 66 L44 46 L52 56 L60 42 L72 66 Z','M28 66 L50 40 L72 66 Z M44 52 l6 -7 6 7','M30 66 L40 54 L46 60 L56 44 L70 66 Z'][h % 3];
  const outline = shape === 2 ? '<path d="M35 6 H65 L94 35 V65 L65 94 H35 L6 65 V35 Z" fill="none" stroke="currentColor" stroke-width="3"/>' :
    `<circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" stroke-width="3"/>${shape === 1 ? '<circle cx="50" cy="50" r="40.5" fill="none" stroke="currentColor" stroke-width="1"/>' : ''}`;
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${esc(park.name)} stamp${d ? ', ' + esc(fdate(date)) : ''}" style="color:${date ? ink : 'currentColor'}">
<defs><path id="${id}a" d="M50 50 m-34 0 a34 34 0 1 1 68 0"/><path id="${id}b" d="M50 50 m-36 0 a36 36 0 1 0 72 0"/></defs>${outline}
<circle cx="50" cy="50" r="28" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2 2"/>
<text font-family="DM Mono,monospace" font-weight="500" font-size="${fs}" letter-spacing="1.2" fill="currentColor" text-anchor="middle"><textPath href="#${id}a" startOffset="50%">${esc(nm)}</textPath></text>
<text font-family="DM Mono,monospace" font-size="7.2" letter-spacing="1.6" fill="currentColor" text-anchor="middle"><textPath href="#${id}b" startOffset="50%">${kind} · ${esc((park.states||'').split(',')[0])}</textPath></text>
<g transform="translate(0 -9) scale(1)" fill="currentColor" opacity=".9"><path d="${peaks}" transform="translate(50 54) scale(.42) translate(-50 -54)"/></g>
<rect x="24" y="52" width="52" height="13" rx="2" fill="currentColor"/><text x="50" y="61.6" font-family="DM Mono,monospace" font-weight="500" font-size="7.6" letter-spacing=".6" fill="${date ? '#f3ead7' : '#0d1714'}" text-anchor="middle">${dl}</text>
<path d="M18 72 h64" stroke="currentColor" stroke-width=".8" opacity=".0"/></svg>`;
}
function ensureRough(){
  if ($('#rough')) return;
  const s = document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('width','0'); s.setAttribute('height','0'); s.setAttribute('aria-hidden','true'); s.style.position='absolute';
  s.innerHTML = '<filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.6"/><feComponentTransfer><feFuncA type="discrete" tableValues="0 1 1 1 .85 1"/></feComponentTransfer></filter>';
  document.body.appendChild(s);
}

/* odometer */
function odo(el, value){
  const s = String(value); el.innerHTML = '<span class="sr">' + s + '</span>';
  const vis = document.createElement('span'); vis.setAttribute('aria-hidden','true'); vis.style.display='contents';
  [...s].forEach((ch, i) => {
    if (!/\d/.test(ch)){ const sp = document.createElement('span'); sp.className='sep'; sp.textContent = ch; vis.appendChild(sp); return; }
    const dg = document.createElement('span'); dg.className = 'dg';
    dg.innerHTML = '<span>' + '0123456789'.split('').map(n => `<i>${n}</i>`).join('') + '</span>';
    const col = dg.firstChild; const n = +ch;
    if (RM) col.style.transform = `translateY(-${n*1.25}em)`;
    else { col.style.transform = 'translateY(0)'; col.style.transitionDelay = (i*120) + 'ms'; requestAnimationFrame(() => requestAnimationFrame(() => col.style.transform = `translateY(-${n*1.25}em)`)); }
    vis.appendChild(dg);
  });
  el.appendChild(vis);
}
function whenSeen(el, fn){
  if (!('IntersectionObserver' in window) || RM){ fn(); return; }
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)){ io.disconnect(); fn(); } }, {threshold:.25}); io.observe(el);
}

/* image tile helper */
const isVid = p => !!p && (p.media_kind === 'video' || !!p.path_video);
const dur = s => { s = Math.round(+s || 0); return s ? `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}` : ''; };
const PLAY = '<span class="vplay" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span>';
function tile(p, i, {size='thumb', cap=true}={}){
  const w = p.width || 4, h = p.height || 3;
  if (isVid(p)) return `<button class="tile is-video" data-i="${i}" data-vid="${esc(p.path_video || '')}" data-id="${p.id}" style="--dom:${esc(p.dominant||'#1c2a24')}" aria-label="Play video clip: ${esc(p.title || 'video')}">${p.path_thumb ? `<img src="${url(p.path_thumb)}" width="${w}" height="${h}" alt="${esc(p.title || p.caption || 'Video clip')}" loading="lazy" decoding="async" onload="this.classList.add('ok')">` : ''}${PLAY}<span class="vbadge mono" aria-hidden="true">▶ ${dur(p.duration_s) || 'Clip'}</span>${cap && (p.title||p.caption)?`<span class="cap">${esc(p.title||p.caption)}</span>`:''}</button>`;
  return `<button class="tile" data-i="${i}" style="--dom:${esc(p.dominant||'#1c2a24')}" aria-label="Open ${esc(p.title || 'photo')}"><img src="${url(size==='thumb'?p.path_thumb:p.path_display)}" width="${w}" height="${h}" alt="${esc(p.title || p.caption || 'Photo')}" loading="lazy" decoding="async" onload="this.classList.add('ok')">${p.favorite?'<span class="fav" aria-label="Favorite">★</span>':''}${cap && (p.title||p.caption)?`<span class="cap">${esc(p.title||p.caption)}</span>`:''}</button>`;
}

/* lightbox */
let lb = null;
function lightbox(list, index=0, opts={}){
  if (!list.length) return;
  const prevFocus = document.activeElement;
  const el = document.createElement('div'); el.className = 'lbx'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Photo viewer');
  el.innerHTML = `<div class="lbx-stage"><span class="lbx-count mono"></span><img alt=""><button class="lbx-nav p" aria-label="Previous photo">‹</button><button class="lbx-nav n" aria-label="Next photo">›</button><button class="lbx-x" aria-label="Close viewer">✕</button><button class="btn ghost sm lbx-toggle" aria-expanded="true">Details</button></div><aside class="lbx-info" aria-live="polite"></aside>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  if (innerWidth < 860) el.classList.add('min');
  const img = $('img', el), info = $('.lbx-info', el), cnt = $('.lbx-count', el);
  let i = index;
  function render(){
    const p = list[i]; img.classList.add('swap');
    const oldV = $('.lbx-stage > video', el); if (oldV){ oldV.pause(); oldV.remove(); }
    img.hidden = false;
    if (isVid(p)){
      img.hidden = true;
      const v = document.createElement('video'); v.controls = true; v.playsInline = true; v.preload = 'metadata'; v.setAttribute('playsinline','');
      if (p.path_thumb || p.path_display) v.poster = url(p.path_display || p.path_thumb);
      v.src = url(p.path_video); v.setAttribute('aria-label', p.title || 'Video clip');
      st0.insertBefore(v, $('.lbx-nav', el));
      cnt.textContent = `${i+1} / ${list.length}`;
      fillInfo(p); return;
    }
    const pre = new Image(); pre.src = url(p.path_display);
    pre.onload = () => { img.src = pre.src; img.alt = p.title || p.caption || 'Photo'; img.classList.remove('swap'); };
    [list[i+1], list[i-1]].forEach(n => { if (n) { const x = new Image(); x.src = url(n.path_display); } });
    cnt.textContent = `${i+1} / ${list.length}`;
    fillInfo(p);
  }
  function fillInfo(p){
    const park = opts.parks && p.park_id ? opts.parks.find(k => k.id === p.park_id) : null;
    const where = [p.place, park ? park.name : '', p.state].filter(Boolean).filter((v,k,a)=>a.indexOf(v)===k).join(' · ');
    info.innerHTML = `<p class="mono">${esc(fdate(p.taken_at) || 'Undated')}</p><h2>${esc(p.title || 'Untitled')}</h2>${p.caption?`<p>${esc(p.caption)}</p>`:''}${p.story?`<p style="white-space:pre-line">${esc(p.story)}</p>`:''}
<dl>${where?`<dt>Where</dt><dd>${park?`<a href="park.html?p=${esc(park.code)}">${esc(where)}</a>`:esc(where)}</dd>`:''}${p.camera?`<dt>Camera</dt><dd>${esc(p.camera)}</dd>`:''}${p.lat!=null&&!p.hide_location?`<dt>GPS</dt><dd class="mono">${(+p.lat).toFixed(4)}, ${(+p.lng).toFixed(4)}</dd>`:''}</dl>
${(p.tags||[]).filter(t=>t!=='sample').length?`<div class="tags">${p.tags.filter(t=>t!=='sample').map(t=>`<a href="photos.html?tag=${encodeURIComponent(t)}">#${esc(t)}</a>`).join('')}</div>`:''}
<div class="acts"><button class="btn sign sm" data-a="share">Share</button><button class="btn ghost sm" data-a="postcard">Postcard</button><button class="btn ghost sm" data-a="show">Slideshow from here</button>${opts.allowDownload?'<button class="btn ghost sm" data-a="dl">Download</button>':''}</div>
${p.credit?`<p class="credit">Photo: ${p.credit_url?`<a href="${esc(p.credit_url)}" target="_blank" rel="noopener">${esc(p.credit)}</a>`:esc(p.credit)}${p.is_sample?' · Sample photo':''}</p>`:''}`;
    if (opts.onChange) opts.onChange(p);
  }
  const go = d => { i = (i + d + list.length) % list.length; render(); };
  function close(){ $$('video', el).forEach(v => v.pause()); el.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', key); lb = null; if (opts.onClose) opts.onClose(); if (prevFocus) prevFocus.focus(); }
  function key(e){
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'Tab'){ const f = $$('button,a[href]', el).filter(x => x.offsetParent); const a = f[0], z = f[f.length-1];
      if (e.shiftKey && document.activeElement === a){ e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); } }
  }
  document.addEventListener('keydown', key);
  $('.lbx-x', el).onclick = close; $('.lbx-nav.p', el).onclick = () => go(-1); $('.lbx-nav.n', el).onclick = () => go(1);
  $('.lbx-toggle', el).onclick = e => { const m = el.classList.toggle('min'); e.currentTarget.setAttribute('aria-expanded', String(!m)); };
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-a]'); if (!a) return; const p = list[i];
    if (a.dataset.a === 'share') share({title: p.title || 'Photo', text: (p.title||'A photo') + ' · Dale Campion', link: photoLink(p, opts)});
    if (a.dataset.a === 'postcard') postcard(p, {parks: opts.parks});
    if (a.dataset.a === 'show'){ close(); window.DC.slideshow && DC.slideshow(list, i, opts); }
    if (a.dataset.a === 'dl') download(p);
  });
  const st0 = $('.lbx-stage', el);
  let sx = null, sy = 0; const st = $('.lbx-stage', el);
  st.addEventListener('pointerdown', e => { if (e.target.closest('button,video')) return; sx = e.clientX; sy = e.clientY; });
  st.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1); });
  render(); $('.lbx-x', el).focus(); lb = {close};
}
function photoLink(p, opts={}){
  if (opts.link) return opts.link(p);
  const u = new URL(location.href); u.searchParams.set('photo', p.id); return u.toString();
}
async function download(p){
  try{ const b = await (await fetch(url(p.path_display))).blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b);
    a.download = (p.title || 'photo').replace(/[^\w-]+/g,'-').toLowerCase() + '.webp'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  catch(e){ toast('Download failed. Try again.'); }
}

/* modal */
function modal(html, {label='Dialog', onClose}={}){
  const prev = document.activeElement;
  const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true'); m.setAttribute('aria-label', label);
  m.innerHTML = `<div class="modal-in"><button class="modal-x" aria-label="Close">✕</button>${html}</div>`;
  document.body.appendChild(m);
  const close = () => { m.remove(); document.removeEventListener('keydown', k); onClose && onClose(); prev && prev.focus && prev.focus(); };
  const k = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', k);
  $('.modal-x', m).onclick = close; m.addEventListener('click', e => { if (e.target === m) close(); });
  setTimeout(() => $('.modal-x', m).focus(), 30);
  return {el: m, close};
}

/* "Greetings from" postcard generator */
function loadImg(src){ return new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function postcard(p, {parks, title}={}){
  const park = parks && p.park_id ? parks.find(k => k.id === p.park_id) : null;
  let word = (title || (park && (park.short_name || park.name)) || p.place || p.title || 'The Trail').toUpperCase();
  const m = modal(`<div class="postcard"><p class="kicker mono">Postcard</p><h2>Greetings from…</h2><p class="sub">A vintage big-letter postcard made from this photo. Change the words, then share or save it.</p>
<div class="pc-opts"><label><span class="sr">Big letters</span><input type="text" maxlength="22" value="${esc(word)}" data-pc="word"></label><button class="btn sign sm" data-pc="share">Share postcard</button><button class="btn ghost sm" data-pc="save">Save image</button></div><canvas width="1800" height="1200" aria-label="Postcard preview"></canvas></div>`, {label:'Postcard'});
  const cv = $('canvas', m.el), ctx = cv.getContext('2d'); let im;
  try { im = await loadImg(url(p.path_display)); } catch(e){ toast('Could not load the photo.'); return; }
  await Promise.all([document.fonts.load('900 200px Fraunces'), document.fonts.load('italic 400 80px Fraunces'), document.fonts.load('500 30px "DM Mono"')]).catch(()=>{});
  function cover(img, x, y, w, h){ const r = Math.max(w/img.width, h/img.height), iw = img.width*r, ih = img.height*r; ctx.drawImage(img, x + (w-iw)/2, y + (h-ih)/2, iw, ih); }
  function draw(){
    const W = 1800, H = 1200, B = 46; word = $('[data-pc=word]', m.el).value.toUpperCase() || ' ';
    ctx.fillStyle = '#f3ead7'; ctx.fillRect(0,0,W,H);
    ctx.save(); ctx.beginPath(); ctx.roundRect(B, B, W-2*B, H-2*B, 18); ctx.clip(); cover(im, B, B, W-2*B, H-2*B);
    ctx.fillStyle = 'rgba(10,16,13,.48)'; ctx.fillRect(B,B,W-2*B,H-2*B); ctx.restore();
    // big letters filled with the photo
    let fs = 420; ctx.font = `900 ${fs}px Fraunces`; while (ctx.measureText(word).width > W - 220 && fs > 80){ fs -= 10; ctx.font = `900 ${fs}px Fraunces`; }
    const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d');
    o.font = ctx.font; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#000'; o.fillText(word, W/2, H/2 + 40);
    o.globalCompositeOperation = 'source-in'; o.filter = 'saturate(1.35) brightness(1.15)';
    const r = Math.max((W-2*B)/im.width, (H-2*B)/im.height); o.drawImage(im, B + ((W-2*B) - im.width*r)/2, B + ((H-2*B) - im.height*r)/2, im.width*r, im.height*r);
    ctx.save(); ctx.font = `900 ${fs}px Fraunces`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
    ctx.lineWidth = 26; ctx.strokeStyle = '#6f4527'; ctx.strokeText(word, W/2, H/2 + 40); ctx.shadowColor = 'transparent';
    ctx.lineWidth = 12; ctx.strokeStyle = '#f3ead7'; ctx.strokeText(word, W/2, H/2 + 40); ctx.restore();
    ctx.drawImage(off, 0, 0);
    ctx.font = 'italic 400 96px Fraunces'; ctx.textAlign = 'center'; ctx.fillStyle = '#f3ead7'; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 16;
    ctx.fillText('Greetings from', W/2, H/2 - fs*0.48 - 10);
    ctx.font = '500 30px "DM Mono"'; ctx.textAlign = 'right'; ctx.fillText('DALECAMPION.COM' + (p.taken_at ? ' · ' + fdate(p.taken_at,'short').toUpperCase() : ''), W - B - 34, H - B - 30); ctx.shadowBlur = 0;
  }
  draw(); $('[data-pc=word]', m.el).addEventListener('input', draw);
  const blob = () => new Promise(r => cv.toBlob(r, 'image/jpeg', .9));
  $('[data-pc=save]', m.el).onclick = async () => { const b = await blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'greetings-from-' + word.toLowerCase().replace(/[^\w]+/g,'-') + '.jpg'; a.click(); };
  $('[data-pc=share]', m.el).onclick = async () => {
    const b = await blob(); const f = new File([b], 'postcard.jpg', {type:'image/jpeg'});
    if (navigator.canShare && navigator.canShare({files:[f]})){ try { await navigator.share({files:[f], title:'Greetings from ' + word}); } catch(e){} }
    else { $('[data-pc=save]', m.el).click(); toast('Saved. Attach it to a text or email.'); }
  };
}

/* chrome */
function chrome(){
  ensureRough();
  const mb = $('.menu-btn'), mn = $('#mnav');
  if (mb) mb.onclick = () => { const o = mb.getAttribute('aria-expanded') === 'true'; mb.setAttribute('aria-expanded', String(!o)); mn.hidden = o; };
  const tb = $('.trailbar'); let tick = false;
  const sp = () => { const h = document.documentElement.scrollHeight - innerHeight; tb.style.setProperty('--sp', h > 0 ? Math.min(1, scrollY / h) : 0); tick = false; };
  if (tb){ addEventListener('scroll', () => { if (!tick){ tick = true; requestAnimationFrame(sp); } }, {passive:true}); sp(); }
  // reveal
  const rv = $$('[data-r]');
  if (RM || !('IntersectionObserver' in window)) rv.forEach(e => e.classList.add('in'));
  else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin:'0px 0px -8% 0px'}); rv.forEach(e => io.observe(e)); }
  // Dale is signed in? offer a shortcut back to the dashboard
  try { if (localStorage.getItem('sb-ovtjiogivgwplblhqcbu-auth-token') && !document.body.classList.contains('is-dash')){ const r = $('.ranger span'); if (r) r.textContent = 'Dashboard'; } } catch(e){}
  // Sasquatch easter egg: type "bigfoot"
  let buf = '';
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
    buf = (buf + (e.key || '').toLowerCase()).slice(-7);
    if (buf === 'bigfoot') squatch();
  });
}
function squatch(){
  const b = document.createElement('div'); b.className = 'squatch-badge'; b.setAttribute('role','status'); b.textContent = 'Sasquatch sighting logged · +1 in the trail register';
  document.body.appendChild(b);
  if (!RM){ const s = document.createElement('div'); s.className = 'squatch'; s.setAttribute('aria-hidden','true');
    s.innerHTML = '<svg viewBox="0 0 100 160"><path fill="currentColor" d="M47 6c9 0 15 7 15 16 0 4-1 7-3 10 8 3 14 9 17 18l9 30c1 4-1 7-5 7-3 0-5-2-6-5l-6-19-2 30 6 50c0 4-3 7-7 7s-6-3-7-6l-6-40-4 40c-1 4-4 6-7 6-4 0-7-3-6-7l4-50-1-30-6 19c-1 3-3 5-6 5-4 0-6-3-5-7l9-30c3-9 9-15 17-18-2-3-3-6-3-10 0-9 6-16 15-16z"/></svg>';
    document.body.appendChild(s); setTimeout(() => s.remove(), 6200); }
  setTimeout(() => b.remove(), 4000);
}
function intro(){
  const el = $('.intro'); if (!el) return;
  let seen = false; try { seen = sessionStorage.getItem('dc-intro'); } catch(e){}
  if (RM || seen){ el.remove(); return; }
  try { sessionStorage.setItem('dc-intro','1'); } catch(e){}
  el.hidden = false; el.removeAttribute('aria-hidden'); el.setAttribute('aria-hidden','true');
  let done = false;
  const end = () => { if (done) return; done = true; el.classList.add('out'); setTimeout(() => el.remove(), 460); removeEventListener('keydown', end); };
  el.addEventListener('click', end); addEventListener('keydown', end); setTimeout(end, 2200);
}

/* view tabs controller */
function viewTabs(root, views, def, render){
  const tabs = $$('.vtab', root).filter(t => views.includes(t.dataset.view));
  $$('.vtab', root).forEach(t => { if (!views.includes(t.dataset.view)) t.remove(); });
  const qs = new URLSearchParams(location.search);
  let cur = views.includes(qs.get('view')) ? qs.get('view') : def;
  function set(v, push){
    cur = v; tabs.forEach(t => { const on = t.dataset.view === v; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    if (push){ const u = new URL(location.href); u.searchParams.set('view', v); history.replaceState(null, '', u); }
    render(v);
  }
  tabs.forEach((t, k) => {
    t.id = 'tab-' + t.dataset.view; t.setAttribute('aria-controls','view');
    t.onclick = () => set(t.dataset.view, true);
    t.onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const n = tabs[(k + d + tabs.length) % tabs.length]; n.focus(); set(n.dataset.view, true); };
  });
  const v = $('#view'); if (v){ v.setAttribute('role','tabpanel'); }
  set(cur, false);
  return {get: () => cur, set};
}

window.DC = Object.assign(window.DC || {}, {isVid, dur, PLAY, C, RM, parkLinks, gq, popLinks, $, $$, esc, url, rest, data, fdate, frange, hash, blaze, toast, share, copy, stamp, odo, whenSeen, tile, lightbox, modal, postcard, viewTabs, loadImg, PCOLS, ACOLS, MEDIA});
document.addEventListener('DOMContentLoaded', () => { chrome(); intro(); });
})();
