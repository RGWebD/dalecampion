/* Display modes: Field grid (masonry), Campfire show (slideshow), Topo map, Trail log (timeline), Field notes (story) */
(function(){
'use strict';
const {$, $$, esc, url, fdate, tile, lightbox, RM} = DC;

/* ---- Field grid: shortest-column masonry, progressive loading ---- */
function grid(el, photos, opts={}){
  el.innerHTML = '';
  if (!photos.length){ el.innerHTML = `<div class="empty"><p>${opts.empty || 'No photos on this trail yet.'}</p></div>`; return; }
  const box = document.createElement('div'); box.className = 'masonry'; el.appendChild(box);
  const ncol = () => { const w = el.clientWidth || innerWidth; return w >= 1100 ? 4 : w >= 720 ? 3 : 2; };
  let n = ncol(), cols, heights, shown = 0; const STEP = 48;
  function reset(){ box.innerHTML = ''; cols = []; heights = []; for (let k = 0; k < n; k++){ const c = document.createElement('div'); c.className = 'mcol'; box.appendChild(c); cols.push(c); heights.push(0); } const s = shown; shown = 0; add(Math.max(s, STEP)); }
  function add(k){
    const end = Math.min(photos.length, shown + k);
    for (; shown < end; shown++){
      const p = photos[shown]; let m = 0; for (let j = 1; j < n; j++) if (heights[j] < heights[m] - 0.01) m = j;
      cols[m].insertAdjacentHTML('beforeend', tile(p, shown)); heights[m] += (p.height || 3) / (p.width || 4);
    }
    more.hidden = shown >= photos.length;
  }
  const more = document.createElement('div'); more.className = 'more'; more.innerHTML = '<button class="btn ghost">Keep hiking · more photos</button>'; el.appendChild(more);
  more.firstChild.onclick = () => add(STEP);
  if ('IntersectionObserver' in window){ const io = new IntersectionObserver(es => { if (es[0].isIntersecting && shown < photos.length) add(STEP); }, {rootMargin:'600px'}); io.observe(more); }
  box.addEventListener('click', e => { const t = e.target.closest('.tile'); if (t) lightbox(photos, +t.dataset.i, opts); });
  reset();
  let rt; const ro = () => { clearTimeout(rt); rt = setTimeout(() => { const m = ncol(); if (m !== n){ n = m; reset(); } }, 150); };
  addEventListener('resize', ro);
}

/* ---- Campfire show: full-screen slideshow ---- */
function slideshow(photos, start=0, opts={}){
  if (!photos.length) return;
  const prevFocus = document.activeElement;
  const el = document.createElement('div'); el.className = 'show'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Campfire show slideshow');
  el.innerHTML = `<div class="show-stage"><div class="show-prog"></div><figure></figure><figure></figure><div class="show-cap" aria-live="polite"></div></div>
<button class="show-x" aria-label="Close slideshow">✕ Close</button>
<div class="show-bar"><button data-k="prev" aria-label="Previous">◂</button><button data-k="play" aria-label="Pause">❚❚</button><button data-k="next" aria-label="Next">▸</button>
<button data-k="speed" aria-label="Change speed">7 s</button><button data-k="shuffle" aria-pressed="false">Shuffle</button><button data-k="fill" aria-pressed="false">Fill screen</button><button data-k="cap" aria-pressed="true">Captions</button><button data-k="fs">Full screen</button></div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  const figs = $$('figure', el), cap = $('.show-cap', el), prog = $('.show-prog', el);
  let order = photos.map((_, k) => k), pos = Math.max(0, order.indexOf(start)), playing = true, dur = 7000, flip = 0, timer, t0;
  const speeds = [5000, 7000, 10000, 14000];
  function show(){
    const p = photos[order[pos]]; flip ^= 1; const f = figs[flip], o = figs[flip ^ 1];
    $$('video', el).forEach(v => v.pause());
    if (DC.isVid && DC.isVid(p)){
      const v = document.createElement('video'); v.controls = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', '');
      if (p.path_display || p.path_thumb) v.poster = url(p.path_display || p.path_thumb);
      v.src = url(p.path_video); v.setAttribute('aria-label', p.title || 'Video clip');
      f.innerHTML = ''; f.appendChild(v); f.classList.add('on', 'is-video'); o.classList.remove('on'); o.classList.remove('is-video');
      cap.innerHTML = $('[data-k=cap]', el).getAttribute('aria-pressed') === 'true' ? `<span>${esc(fdate(p.taken_at) || '')}${p.place ? ' · ' + esc(p.place) : ''} · ${pos + 1} of ${order.length}</span><b>${esc(p.title || '')}</b>` : '';
      clearTimeout(timer); prog.style.transition = 'none'; prog.style.width = '0';
      v.onended = () => { if (playing) go(1); };
      if (playing) v.play().catch(() => {});
      return;
    }
    o.classList.remove('is-video');
    const im = new Image(); im.alt = p.title || p.caption || 'Photo'; im.decoding = 'async';
    im.onload = () => {
      f.innerHTML = ''; f.appendChild(im);
      f.style.setProperty('--dur', (dur/1000 + 1.5) + 's'); f.style.setProperty('--px', ((pos % 3) - 1) * 1.6 + '%'); f.style.setProperty('--py', ((pos % 2) ? 1 : -1) * 1.2 + '%');
      f.classList.add('on'); o.classList.remove('on');
      cap.innerHTML = $('[data-k=cap]', el).getAttribute('aria-pressed') === 'true' ? `<span>${esc(fdate(p.taken_at) || '')}${p.place ? ' · ' + esc(p.place) : ''} · ${pos + 1} of ${order.length}</span><b>${esc(p.title || '')}</b>` : '';
      const nx = photos[order[(pos + 1) % order.length]]; if (nx){ const pre = new Image(); pre.src = url(nx.path_display); }
      sched();
    };
    im.src = url(p.path_display);
  }
  function sched(){
    clearTimeout(timer); prog.style.transition = 'none'; prog.style.width = '0';
    if (!playing) return;
    requestAnimationFrame(() => { prog.style.transition = `width ${dur}ms linear`; prog.style.width = '100%'; });
    timer = setTimeout(() => go(1), dur);
  }
  function go(d){ pos = (pos + d + order.length) % order.length; show(); }
  function close(){ clearTimeout(timer); clearTimeout(idleT); if (document.fullscreenElement) document.exitFullscreen().catch(()=>{}); el.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', key); prevFocus && prevFocus.focus && prevFocus.focus(); }
  function key(e){
    poke();
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === ' '){ e.preventDefault(); toggle(); } else if (e.key === 'f') fs();
  }
  function toggle(){ playing = !playing; const b = $('[data-k=play]', el); b.textContent = playing ? '❚❚' : '▶'; b.setAttribute('aria-label', playing ? 'Pause' : 'Play'); sched(); }
  function fs(){ if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen && el.requestFullscreen().catch(()=>{}); }
  let idleT; function poke(){ el.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => el.classList.add('idle'), 2600); }
  el.addEventListener('pointermove', poke); el.addEventListener('pointerdown', poke);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k;
    if (k === 'prev') go(-1); if (k === 'next') go(1); if (k === 'play') toggle(); if (k === 'fs') fs();
    if (k === 'speed'){ dur = speeds[(speeds.indexOf(dur) + 1) % speeds.length]; b.textContent = dur/1000 + ' s'; sched(); }
    if (k === 'shuffle'){ const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); const cur = order[pos];
      order = photos.map((_, j) => j); if (on){ for (let j = order.length - 1; j > 0; j--){ const r = Math.floor(Math.random() * (j + 1)); [order[j], order[r]] = [order[r], order[j]]; } } pos = order.indexOf(cur); }
    if (k === 'fill'){ const on = el.classList.toggle('fill'); b.setAttribute('aria-pressed', String(on)); }
    if (k === 'cap'){ const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); cap.style.display = on ? '' : 'none'; }
  });
  $('.show-x', el).onclick = close;
  let sx = null; const st = $('.show-stage', el);
  st.addEventListener('pointerdown', e => sx = e.clientX); st.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1); });
  document.addEventListener('keydown', key);
  show(); poke(); $('.show-x', el).focus();
}
function showLauncher(el, photos, opts={}){
  el.innerHTML = `<div class="show-start"><div><p class="kicker mono">Campfire show · ${photos.length} slides</p><h3>${esc(opts.title || 'Lights down. Feet up.')}</h3><p>Full screen, slow pans, one photo after another. Arrow keys or swipe to move, space to pause, Esc to leave.</p><button class="btn sign">Start the show ▸</button></div></div>`;
  $('button', el).onclick = () => slideshow(photos, 0, opts);
  if (!photos.length) $('button', el).disabled = true;
}

/* ---- Topo map ---- */
let tileErr = false;
function baseMap(el, opts={}){
  const map = L.map(el, {scrollWheelZoom: false, worldCopyJump: true, zoomControl: true, attributionControl: true});
  const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {maxZoom: 17, subdomains: 'abc', attribution: 'Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM · Style © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)'});
  const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'});
  let errs = 0; topo.on('tileerror', () => { if (++errs > 6 && !tileErr){ tileErr = true; map.removeLayer(topo); osm.addTo(map); } });
  (tileErr ? osm : topo).addTo(map);
  map.on('focus', () => map.scrollWheelZoom.enable()); map.on('blur', () => map.scrollWheelZoom.disable());
  el.addEventListener('click', () => map.scrollWheelZoom.enable(), {once: true});
  return map;
}
function photoMap(el, photos, opts={}){
  el.innerHTML = '<div class="map" role="region" aria-label="Map of photo locations"></div><p class="mono count" style="margin-top:14px"></p>';
  const parks = opts.parks || [];
  const pts = photos.map((p, i) => {
    if (p.lat != null && p.lng != null && !p.hide_location) return {p, i, lat: +p.lat, lng: +p.lng};
    const k = p.park_id && parks.find(x => x.id === p.park_id); return k ? {p, i, lat: k.lat, lng: k.lng, approx: true} : null;
  }).filter(Boolean);
  $('.count', el).textContent = pts.length ? `${pts.length} of ${photos.length} photos have a location${pts.some(x=>x.approx)?' (some pinned at their park)':''}` : 'None of these photos have a location yet.';
  if (!window.L) return;
  const map = baseMap($('.map', el));
  if (!pts.length){ map.setView([44.5, -118], 5); return; }
  map.fitBounds(L.latLngBounds(pts.map(x => [x.lat, x.lng])).pad(.2), {maxZoom: 11});
  let layer = L.layerGroup().addTo(map);
  function draw(){
    layer.clearLayers(); const cells = new Map(); const z = map.getZoom();
    pts.forEach(x => { const pt = map.project([x.lat, x.lng], z); const key = Math.floor(pt.x / 64) + ':' + Math.floor(pt.y / 64); (cells.get(key) || cells.set(key, []).get(key)).push(x); });
    cells.forEach(g => {
      const f = g[0], lat = g.reduce((s, x) => s + x.lat, 0) / g.length, lng = g.reduce((s, x) => s + x.lng, 0) / g.length;
      const icon = L.divIcon({className: '', iconSize: [46, 46], iconAnchor: [23, 23], html: `<div class="pin" style="position:relative"><img src="${url(f.p.path_thumb)}" alt="">${g.length > 1 ? `<b>${g.length}</b>` : ''}</div>`});
      const m = L.marker([lat, lng], {icon, keyboard: true, title: (f.p.title || 'Photo') + (g.length > 1 ? ` and ${g.length - 1} more` : '')}).addTo(layer);
      const list = g.map(x => x.p);
      m.bindPopup(`<div class="pop"><h4>${esc(f.p.place || (parks.find(k=>k.id===f.p.park_id)||{}).name || f.p.title || 'Here')}</h4><p>${g.length} photo${g.length>1?'s':''}</p><div class="pthumbs">${list.slice(0, 6).map((p, k) => `<button data-k="${k}" aria-label="Open ${esc(p.title||'photo')}"><img src="${url(p.path_thumb)}" alt=""></button>`).join('')}</div><a href="#" data-all>Open ${g.length > 1 ? 'all ' + g.length : 'photo'} ▸</a></div>`);
      m.on('popupopen', e => { const n = e.popup.getElement(); n.querySelectorAll('[data-k]').forEach(b => b.onclick = () => lightbox(list, +b.dataset.k, opts)); n.querySelector('[data-all]').onclick = ev => { ev.preventDefault(); lightbox(list, 0, opts); }; });
    });
  }
  map.on('zoomend', draw); draw();
  return map;
}

/* ---- Trail log: timeline by year and month ---- */
function timeline(el, photos, opts={}){
  const parks = opts.parks || [];
  const dated = photos.filter(p => p.taken_at).sort((a, b) => a.taken_at < b.taken_at ? 1 : -1);
  const und = photos.filter(p => !p.taken_at);
  if (!photos.length){ el.innerHTML = '<div class="empty"><p>Nothing in the trail log yet.</p></div>'; return; }
  const years = new Map();
  dated.forEach(p => { const d = new Date(p.taken_at), y = d.getFullYear(), m = d.getMonth(); if (!years.has(y)) years.set(y, new Map()); const ym = years.get(y); if (!ym.has(m)) ym.set(m, []); ym.get(m).push(p); });
  const list = dated.concat(und); const idx = new Map(list.map((p, i) => [p.id, i]));
  let h = '<div class="tlog">';
  years.forEach((ms, y) => {
    const n = [...ms.values()].reduce((s, a) => s + a.length, 0);
    h += `<section class="tl-year"><h3>${y}</h3><p class="mono count">${n} frame${n>1?'s':''}</p></section>`;
    ms.forEach((ps, m) => {
      const places = [...new Set(ps.map(p => (p.park_id && (parks.find(k => k.id === p.park_id) || {}).short_name) || p.place || p.state).filter(Boolean))].slice(0, 4);
      const show = ps.slice(0, 11);
      h += `<div class="tl-month"><h4>${DC.fdate(new Date(y, m, 15).toISOString(), 'my')}</h4><p>${ps.length} photo${ps.length>1?'s':''}${places.length ? ' · ' + places.map(esc).join(', ') : ''}</p><div class="tl-strip">${show.map(p => tile(p, idx.get(p.id), {cap:false})).join('')}${ps.length > show.length ? `<button class="tile tl-more" data-i="${idx.get(ps[show.length].id)}" style="display:grid;place-items:center;color:var(--cream);font:600 15px var(--mono)">+${ps.length - show.length} more</button>` : ''}</div></div>`;
    });
  });
  if (und.length) h += `<section class="tl-year"><h3>Undated</h3></section><div class="tl-month"><div class="tl-strip">${und.slice(0, 24).map(p => tile(p, idx.get(p.id), {cap:false})).join('')}</div></div>`;
  el.innerHTML = h + '</div>';
  el.onclick = e => { const t = e.target.closest('.tile'); if (t) lightbox(list, +t.dataset.i, opts); };
}

/* ---- Field notes: story layout ---- */
function story(el, album, photos, opts={}){
  if (!photos.length){ el.innerHTML = '<div class="empty"><p>No photos on this trail yet.</p></div>'; return; }
  let h = '<article class="story">';
  if (album.story) h += `<div class="st-intro">${esc(album.story)}</div>`;
  let side = 0, loose = [];
  const flush = () => { if (!loose.length) return; h += `<div class="st-row full"><div class="st-media"><div class="masonry" style="padding:0 clamp(18px,4vw,40px)">${loose.map(x => `<div class="mcol">${tile(x.p, x.i)}</div>`).join('')}</div></div></div>`; loose = []; };
  photos.forEach((p, i) => {
    const hasText = p.story || p.caption || p.title;
    if (!hasText){ loose.push({p, i}); if (loose.length === 3) flush(); return; }
    flush();
    const wide = (p.width || 4) / (p.height || 3) > 1.45 && (i % 4 === 0);
    const meta = [fdate(p.taken_at), p.place].filter(Boolean).join(' · ');
    if (wide) h += `<div class="st-row full" data-r><div class="st-media">${tile(p, i, {size:'display', cap:false})}</div><div class="st-text"><p class="mono">${esc(meta)}</p><h3>${esc(p.title || '')}</h3>${p.caption ? `<p>${esc(p.caption)}</p>` : ''}${p.story ? `<p>${esc(p.story)}</p>` : ''}</div></div>`;
    else { h += `<div class="st-row${side ? ' flip' : ''}" data-r><div class="st-media">${tile(p, i, {size:'display', cap:false})}</div><div class="st-text"><p class="mono">${esc(meta)}</p><h3>${esc(p.title || '')}</h3>${p.caption ? `<p>${esc(p.caption)}</p>` : ''}${p.story ? `<p>${esc(p.story)}</p>` : ''}</div></div>`; side ^= 1; }
  });
  flush();
  el.innerHTML = h + '</article>';
  el.onclick = e => { const t = e.target.closest('.tile'); if (t) lightbox(photos, +t.dataset.i, opts); };
  const rv = $$('[data-r]', el);
  if (RM || !('IntersectionObserver' in window)) rv.forEach(x => x.classList.add('in'));
  else { const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting){ x.target.classList.add('in'); io.unobserve(x.target); } }), {rootMargin: '0px 0px -5% 0px'}); rv.forEach(x => io.observe(x)); }
}

function render(view, el, photos, opts={}){
  el.onclick = null;
  if (view === 'grid') return grid(el, photos, opts);
  if (view === 'show') return showLauncher(el, photos, opts);
  if (view === 'map') return photoMap(el, photos, opts);
  if (view === 'timeline') return timeline(el, photos, opts);
  if (view === 'story') return story(el, opts.album || {}, photos, opts);
}

/* trailhead sign card for an album */
function sign(a, n, cover){
  const c = cover ? `<img src="${url(cover.path_thumb)}" alt="" loading="lazy" decoding="async">` : '';
  return `<a class="trailhead" href="album.html?a=${encodeURIComponent(a.slug)}"><div class="th-img" style="background:${esc(cover && cover.dominant || '#1c2a24')}">${c}<span class="blaze" style="--b:${DC.blaze(a.slug)}"></span>${a.is_sample ? '<span class="tag-sample">Sample</span>' : ''}</div>
<div class="th-sign"><b>${esc(a.title)}</b><span class="mono"><span>${esc(DC.frange(a.start_date, a.end_date) || 'Trip')}</span><span>${n} frame${n === 1 ? '' : 's'}</span></span></div><div class="th-foot">${esc(a.subtitle || '')}</div></a>`;
}
async function albumCards(el, {limit, exclude, parkId}={}){
  const [albums, ap, photos] = await Promise.all([DC.data.albums(), DC.data.albumPhotos(), DC.data.photos()]);
  const byId = new Map(photos.map(p => [p.id, p]));
  let list = albums.filter(a => a.slug !== exclude && (!parkId || a.park_id === parkId || ap.some(x => x.album_id === a.id && (byId.get(x.photo_id) || {}).park_id === parkId)));
  if (limit) list = list.slice(0, limit);
  if (!list.length){ el.innerHTML = '<div class="empty"><p>No albums here yet.</p></div>'; return list; }
  el.innerHTML = list.map(a => { const ids = ap.filter(x => x.album_id === a.id); const cover = byId.get(a.cover_photo_id) || byId.get((ids[0] || {}).photo_id); return sign(a, ids.length, cover); }).join('');
  return list;
}

Object.assign(window.DC, {grid, slideshow, showLauncher, photoMap, baseMap, timeline, story, render, sign, albumCards});
})();
