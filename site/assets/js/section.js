/* Section landing pages: National Park Trips (park passport), Family (scrapbook + slide carousel), Europe & Overseas (passport + boarding passes + world map), and any section Dale adds */
(async function(){
'use strict';
const {$, $$, esc, url, fdate, frange, data, isVid} = DC;
const root = $('#secroot');
const qs = new URLSearchParams(location.search);
const slug = qs.get('s') || 'national-park-trips';

let [sections, albums, ap, photos, posts, parks, visits] = await Promise.all([data.sections(), data.albums(), data.albumPhotos(), data.photos(), data.posts().catch(() => []), data.parks(), data.visits()]);
const sec = sections.find(s => s.slug === slug);
if (!sec){ root.innerHTML = `<section class="sec"><div class="wrap"><p class="kicker mono">Sections</p><h1>That section isn't in the journal.</h1><p class="lede">Try one of these:</p><div class="chips" style="margin-top:18px">${sections.map(s => `<a class="chip" href="section.html?s=${encodeURIComponent(s.slug)}">${esc(s.title)}</a>`).join('')}</div></div></section>`; return; }
document.body.classList.add('sec-' + sec.theme);
document.title = `${sec.title} · Dale Campion`;
const setMeta = (sel, v) => { const m = $(sel); if (m) m.setAttribute('content', v); };
setMeta('meta[name=description]', `${sec.title}: albums, video clips and journal posts from Dale Campion.`);

const byId = new Map(photos.map(p => [p.id, p]));
const albumOf = new Map(); ap.forEach(x => { if (!albumOf.has(x.photo_id)) albumOf.set(x.photo_id, []); albumOf.get(x.photo_id).push(x.album_id); });
const secAlbums = albums.filter(a => a.section_id === sec.id);
const secAlbumIds = new Set(secAlbums.map(a => a.id));
// media in this section: directly assigned, or inside one of the section's (public) albums
const secPhotos = photos.filter(p => p.section_id === sec.id || (albumOf.get(p.id) || []).some(a => secAlbumIds.has(a)));
const loose = secPhotos.filter(p => p.section_id === sec.id && !(albumOf.get(p.id) || []).some(a => secAlbumIds.has(a)));
const clips = secPhotos.filter(isVid);
const stills = secPhotos.filter(p => !isVid(p));
const secPosts = posts.filter(p => p.section_id === sec.id && p.status === 'published');
const coverOf = a => byId.get(a.cover_photo_id) || byId.get((ap.find(x => x.album_id === a.id) || {}).photo_id);
const countOf = a => ap.filter(x => x.album_id === a.id && byId.has(x.photo_id)).length;
const titleHtml = t => esc(t).replace(/&amp;/g, '<span class="amp">&amp;</span>');
const rot = s => ((DC.hash(s) % 7) - 3) * 1.1;

/* ---------- heroes ---------- */
function heroPassport(){
  const np = parks.filter(p => p.kind === 'national');
  const stamped = new Map(); visits.forEach(v => { if (!stamped.has(v.park_id)) stamped.set(v.park_id, v); });
  const got = np.filter(p => stamped.has(p.id));
  const stamps = got.slice(-6).reverse();
  const cov = byId.get(sec.cover_photo_id) || clips[0] || stills.find(p => p.favorite) || stills[0];
  return `<section class="shero sh-passport"><div class="topo-bg" aria-hidden="true"></div><div class="wrap sh-in">
<div class="passport-book">
  <div class="pb-cover" aria-hidden="true"><span class="mono">United States</span><b>Park<br>Passport</b><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 44 L24 24 L30 32 L37 20 L54 44 Z" fill="currentColor"/><path d="M8 50h48" stroke="currentColor" stroke-width="2"/></svg><span class="mono">Dale Campion</span></div>
  <div class="pb-page">
    <p class="kicker mono">Section · Park passport</p><h1>${titleHtml(sec.title)}</h1>
    <p class="lede">${esc(sec.intro || sec.tagline || '')}</p>
    <div class="pb-stamps" aria-label="Recent passport stamps">${stamps.map(p => `<span class="pb-stamp">${DC.stamp(p, stamped.get(p.id).visited_on)}</span>`).join('') || '<p class="mono small">No parks stamped yet.</p>'}</div>
    <p class="mono pb-count">${got.length} of ${np.length} national parks stamped</p>
    <div class="ctas"><a class="btn sign" href="parks.html">Open the parks roadmap ▸</a>${secPhotos.length ? '<button class="btn ghost" data-showall>Campfire show ▸</button>' : ''}</div>
  </div>
</div>
${cov ? `<figure class="sh-slide mount" data-open="${cov.id}"><div class="mount-win">${isVid(cov) ? `<img src="${url(cov.path_thumb)}" alt="${esc(cov.title || '')}">${DC.PLAY}` : `<img src="${url(cov.path_display)}" alt="${esc(cov.title || '')}" fetchpriority="high">`}</div><figcaption class="mount-label"><span class="hand">${esc(cov.title || sec.title)}</span><span class="no">${esc(fdate(cov.taken_at, 'short').toUpperCase())}</span></figcaption></figure>` : ''}
</div></section>`;
}
function heroScrapbook(){
  const pics = (secPhotos.length ? secPhotos : []).slice(0, 5);
  return `<section class="shero sh-scrap"><div class="wrap sh-in">
<div class="scrap-copy"><p class="kicker mono">Section · Family scrapbook</p><h1>${titleHtml(sec.title)}</h1><p class="lede">${esc(sec.intro || sec.tagline || '')}</p>
<div class="ctas">${secPhotos.length ? '<button class="btn sign" data-showall>Slide night ▸</button>' : ''}<a class="btn ghost" href="#albums">Albums ▾</a></div></div>
<div class="scrap-page" aria-label="Photos from the family scrapbook">
  <span class="tape t1" aria-hidden="true"></span><span class="tape t2" aria-hidden="true"></span>
  ${pics.length ? pics.map((p, i) => `<figure class="polaroid p${i}" style="--r:${rot(p.id)}deg" data-open="${p.id}"><div class="pol-win">${p.path_thumb ? `<img src="${url(i < 2 ? p.path_display : p.path_thumb)}" alt="${esc(p.title || 'Family photo')}">` : ''}${isVid(p) ? DC.PLAY : ''}</div><figcaption class="hand">${esc(p.title || '')}</figcaption></figure>`).join('')
    : `<div class="scrap-empty"><span class="mono">Page 1</span><b class="hand">The first family photos go here.</b><p>Dale adds them from the Ranger station and puts them in the Family section.</p></div>`}
</div></div></section>`;
}
function heroOverseas(){
  const cov = byId.get(sec.cover_photo_id) || secPhotos[0];
  return `<section class="shero sh-over"><div class="wrap sh-in">
<div class="intl-pass" aria-hidden="true"><div class="ip-top"><span class="mono">Passport</span><span class="mono">Passeport</span></div><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" stroke-width="1.6"/><ellipse cx="32" cy="32" rx="12" ry="26" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6 32h52M10 20h44M10 44h44" stroke="currentColor" stroke-width="1.4"/></svg><b>Dale<br>Campion</b><span class="mono ip-mrz">P&lt;USACAMPION&lt;&lt;DALE&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</span></div>
<div class="over-copy"><p class="kicker mono">Section · International passport</p><h1>${titleHtml(sec.title)}</h1><p class="lede">${esc(sec.intro || sec.tagline || '')}</p>
<div class="ctas"><a class="btn sign" href="#worldmap">See the world map ▾</a>${secPhotos.length ? '<button class="btn ghost" data-showall>Slideshow ▸</button>' : ''}</div></div>
${cov ? `<div class="post-stamp" data-open="${cov.id}"><div class="ps-in">${cov.path_thumb ? `<img src="${url(cov.path_display)}" alt="${esc(cov.title || '')}">` : ''}</div><span class="ps-cancel" aria-hidden="true"></span></div>` : ''}
</div></section>`;
}
function heroJournal(){
  return `<section class="shero sh-journal"><div class="topo-bg" aria-hidden="true"></div><div class="wrap"><p class="kicker mono">Section · Field journal</p><h1>${esc(sec.title)}</h1><p class="lede">${esc(sec.intro || sec.tagline || '')}</p></div></section>`;
}

/* ---------- album cards per theme ---------- */
function albumCard(a){
  const c = coverOf(a), n = countOf(a);
  const img = c ? `<img src="${url(c.path_thumb)}" alt="" loading="lazy">` : '';
  const href = `album.html?a=${encodeURIComponent(a.slug)}`;
  const dates = frange(a.start_date, a.end_date);
  if (sec.theme === 'scrapbook') return `<a class="polaroid alb" style="--r:${rot(a.slug)}deg" href="${href}"><span class="tape" aria-hidden="true"></span><span class="pol-win">${img}${c && isVid(c) ? DC.PLAY : ''}</span><span class="hand">${esc(a.title)}</span><span class="mono pol-meta">${esc(dates || 'Family')}${n ? ' · ' + n + ' frame' + (n === 1 ? '' : 's') : ''}</span></a>`;
  if (sec.theme === 'overseas'){
    const code = (a.country || '').slice(0, 3).toUpperCase() || 'INT';
    return `<a class="bpass" href="${href}"><span class="bp-main"><span class="bp-top mono"><span>Boarding pass</span><span>Dale Campion</span></span><span class="bp-route"><b>${esc(code)}</b><svg viewBox="0 0 60 16" aria-hidden="true"><path d="M2 8h50" stroke="currentColor" stroke-dasharray="3 3"/><path d="M52 8l-5-4m5 4l-5 4M30 3l6 5-6 5 2-5-2-5z" fill="currentColor"/></svg><b class="bp-dest">${esc(a.title)}</b></span><span class="bp-meta mono"><span><small>Dates</small>${esc(dates || '—')}</span><span><small>Frames</small>${n}</span><span><small>Seat</small>Window</span></span></span><span class="bp-stub"><span class="bp-img">${img}</span><span class="mono">${esc(a.country || 'Overseas')}</span></span></a>`;
  }
  return DC.sign(a, n, c);
}

/* ---------- clips ---------- */
function clipsBlock(){
  if (!clips.length) return '';
  return `<section class="sec clips-sec"><div class="wrap"><div class="sec-h"><p class="kicker mono">Home movies · Video clips</p><h2>Short clips</h2></div><div class="clips">${clips.map(p => DC.clipCard(p)).join('')}</div></div></section>`;
}

/* ---------- journal ---------- */
function postCard(p){
  const c = byId.get(p.cover_photo_id);
  return `<a class="jcard" href="post.html?p=${encodeURIComponent(p.slug)}"><span class="jc-img">${c ? `<img src="${url(c.path_thumb)}" alt="" loading="lazy">` : '<span class="jc-lines" aria-hidden="true"></span>'}${p.is_sample ? '<span class="tag-sample">Sample</span>' : ''}</span>
<span class="jc-body"><span class="mono jc-date">${esc(fdate(p.posted_on))}</span><b>${esc(p.title || 'Untitled')}</b>${p.excerpt ? `<span class="jc-ex">${esc(p.excerpt)}</span>` : ''}<span class="jc-more mono">Read the entry ▸</span></span></a>`;
}
function journalBlock(){
  return `<section class="sec journal-sec"><div class="wrap"><div class="sec-h row"><div><p class="kicker mono">Journal · ${esc(sec.title)}</p><h2>From the journal</h2></div><a class="btn ghost sm" href="journal.html?s=${encodeURIComponent(sec.slug)}">All journal posts ▸</a></div>
${secPosts.length ? `<div class="jlist">${secPosts.slice(0, 3).map(postCard).join('')}</div>` : `<div class="empty"><p>No journal entries in ${esc(sec.title)} yet.</p></div>`}</div></section>`;
}

/* ---------- passport page: stamps for parks tied to this section ---------- */
function stampsBlock(){
  const ids = new Set([...secAlbums.map(a => a.park_id), ...secPhotos.map(p => p.park_id)].filter(Boolean));
  const list = parks.filter(p => ids.has(p.id));
  if (!list.length) return '';
  const vOf = id => visits.find(v => v.park_id === id);
  return `<section class="sec stamps-sec"><div class="wrap"><div class="sec-h"><p class="kicker mono">Cancellation stamps</p><h2>Parks on these pages</h2></div>
<div class="stamp-links">${list.map(p => { const v = vOf(p.id); return `<a class="stamp-link${v ? '' : ' un'}" href="park.html?p=${encodeURIComponent(p.code)}">${DC.stamp(p, v ? v.visited_on : null)}<span>${esc(p.short_name || p.name)}</span></a>`; }).join('')}</div></div></section>`;
}

/* ---------- family slide carousel ---------- */
function carouselBlock(){
  if (sec.theme !== 'scrapbook' || !secPhotos.length) return '';
  return `<section class="sec carousel-sec"><div class="wrap"><div class="sec-h"><p class="kicker mono">Slide carousel · Click to change</p><h2>The slide carousel</h2></div>
<div class="carousel" data-car><div class="car-tray" aria-hidden="true"></div><div class="car-body"><div class="car-lens"><div class="car-stage" data-car-stage></div></div>
<div class="car-ctl"><button class="sbtn" data-car-prev aria-label="Previous slide">◂</button><p class="mono" data-car-n aria-live="polite"></p><button class="sbtn" data-car-next aria-label="Next slide">▸</button><button class="btn ghost sm" data-car-open>Open big</button></div></div>
<div class="car-knob" aria-hidden="true"><i></i></div></div></div></section>`;
}
function initCarousel(){
  const car = $('[data-car]'); if (!car) return;
  const stage = $('[data-car-stage]', car); let i = 0;
  const list = secPhotos;
  function draw(dir=1){
    const p = list[i];
    stage.innerHTML = `<button class="car-slide" data-open="${p.id}" aria-label="Open ${esc(p.title || 'slide')}" style="--from:${dir * 30}px">${p.path_display ? `<img src="${url(p.path_display)}" alt="${esc(p.title || 'Family slide')}">` : ''}${isVid(p) ? DC.PLAY : ''}<span class="car-cap"><b>${esc(p.title || '')}</b><small class="mono">Slide ${i + 1} of ${list.length}${p.taken_at ? ' · ' + esc(fdate(p.taken_at, 'short')) : ''}</small></span></button>`;
    $('[data-car-n]', car).textContent = `${i + 1} / ${list.length}`;
    car.classList.remove('click'); void car.offsetWidth; car.classList.add('click');
  }
  $('[data-car-prev]', car).onclick = () => { i = (i - 1 + list.length) % list.length; draw(-1); };
  $('[data-car-next]', car).onclick = () => { i = (i + 1) % list.length; draw(1); };
  $('[data-car-open]', car).onclick = () => DC.lightbox(list, i, {parks});
  car.addEventListener('keydown', e => { if (e.key === 'ArrowRight') $('[data-car-next]', car).click(); if (e.key === 'ArrowLeft') $('[data-car-prev]', car).click(); });
  draw();
}

/* ---------- overseas world map ---------- */
function worldBlock(){
  if (sec.theme !== 'overseas') return '';
  return `<section class="sec world-sec" id="worldmap"><div class="wrap"><div class="sec-h"><p class="kicker mono">Route map · Everywhere we've landed</p><h2>The world map</h2><p class="sub">Every overseas album and photo with a location gets a pin. Tap a pin to see it.</p></div>
<div class="map world-map" data-world role="region" aria-label="World map of overseas trips"></div><p class="mono count" data-world-n></p></div></section>`;
}
function initWorld(){
  const el = $('[data-world]'); if (!el || !window.L) return;
  const map = L.map(el, {scrollWheelZoom: false, worldCopyJump: true, minZoom: 1});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
  map.on('focus', () => map.scrollWheelZoom.enable()); el.addEventListener('click', () => map.scrollWheelZoom.enable(), {once: true});
  const pts = [];
  secAlbums.forEach(a => {
    let lat = a.pin_lat, lng = a.pin_lng;
    if (lat == null){ const ps = ap.filter(x => x.album_id === a.id).map(x => byId.get(x.photo_id)).filter(p => p && p.lat != null && !p.hide_location); if (ps.length){ lat = ps.reduce((s, p) => s + +p.lat, 0) / ps.length; lng = ps.reduce((s, p) => s + +p.lng, 0) / ps.length; } }
    if (lat == null && a.park_id){ const k = parks.find(x => x.id === a.park_id); if (k){ lat = k.lat; lng = k.lng; } }
    if (lat != null) pts.push({lat: +lat, lng: +lng, a, cover: coverOf(a)});
  });
  secPhotos.filter(p => p.lat != null && !p.hide_location && !(albumOf.get(p.id) || []).some(x => secAlbumIds.has(x))).forEach(p => pts.push({lat: +p.lat, lng: +p.lng, p}));
  $('[data-world-n]').textContent = pts.length ? `${pts.length} place${pts.length === 1 ? '' : 's'} pinned` : 'No overseas places pinned yet. Add a map pin to an album in the Ranger station.';
  if (!pts.length){ map.setView([30, 5], 2); return; }
  pts.forEach(x => {
    const c = x.cover || x.p;
    const icon = L.divIcon({className: '', iconSize: [44, 52], iconAnchor: [22, 50], html: `<div class="wpin">${c && c.path_thumb ? `<img src="${url(c.path_thumb)}" alt="">` : ''}</div>`});
    const m = L.marker([x.lat, x.lng], {icon}).addTo(map);
    if (x.a) m.bindPopup(`<div class="pop"><h4>${esc(x.a.title)}</h4><p>${esc([x.a.country, frange(x.a.start_date, x.a.end_date)].filter(Boolean).join(' · '))}</p><a href="album.html?a=${encodeURIComponent(x.a.slug)}">Open the album ▸</a></div>`);
    else m.bindPopup(`<div class="pop"><h4>${esc(x.p.title || 'Photo')}</h4><button class="btn ghost sm" data-open="${x.p.id}">Open ▸</button></div>`);
  });
  if (pts.length > 1){ const line = pts.slice().sort((a, b) => String((a.a || a.p).start_date || (a.p || {}).taken_at || '').localeCompare(String((b.a || b.p).start_date || (b.p || {}).taken_at || ''))); L.polyline(line.map(x => [x.lat, x.lng]), {color: '#c0573a', weight: 2, dashArray: '2 7'}).addTo(map); }
  map.fitBounds(L.latLngBounds(pts.map(x => [x.lat, x.lng])).pad(.4), {maxZoom: 6});
}

/* ---------- other sections strip ---------- */
function othersBlock(){
  const others = sections.filter(s => s.id !== sec.id);
  return `<section class="sec others-sec"><div class="wrap"><div class="sec-h"><p class="kicker mono">More of the journal</p><h2>Other sections</h2></div><div class="others">${others.map(s => `<a class="other o-${esc(s.theme)}" href="section.html?s=${encodeURIComponent(s.slug)}"><span class="mono">${esc({passport:'Park passport', scrapbook:'Scrapbook', overseas:'International passport'}[s.theme] || 'Field journal')}</span><b>${esc(s.title)}</b><small>${esc(s.tagline || '')}</small></a>`).join('')}<a class="other o-journal" href="journal.html"><span class="mono">Blog</span><b>Journal</b><small>Every post, all sections</small></a></div></div></section>`;
}

/* ---------- render ---------- */
const hero = {passport: heroPassport, scrapbook: heroScrapbook, overseas: heroOverseas}[sec.theme] || heroJournal;
const albumsTitle = {scrapbook: 'Family albums', overseas: 'Trips abroad', passport: 'Trip albums'}[sec.theme] || 'Albums';
root.innerHTML = hero() +
  `<section class="sec albums-sec" id="albums"><div class="wrap"><div class="sec-h"><p class="kicker mono">${sec.theme === 'overseas' ? 'Boarding passes' : sec.theme === 'scrapbook' ? 'Scrapbook pages' : 'Trailheads'}</p><h2>${albumsTitle}</h2></div>
  ${secAlbums.length ? `<div class="${sec.theme === 'scrapbook' ? 'polaroids' : sec.theme === 'overseas' ? 'bpasses' : 'signs'}">${secAlbums.map(albumCard).join('')}</div>` : `<div class="empty"><p>No albums in ${esc(sec.title)} yet.</p></div>`}</div></section>` +
  carouselBlock() + worldBlock() + clipsBlock() + (sec.theme === 'passport' ? stampsBlock() : '') + journalBlock() +
  (loose.length && sec.theme !== 'scrapbook' ? `<section class="sec"><div class="wrap"><div class="sec-h"><p class="kicker mono">Field grid</p><h2>More from ${esc(sec.title)}</h2></div><div id="view" class="view"></div></div></section>` : '') +
  othersBlock();

if (loose.length && sec.theme !== 'scrapbook') DC.grid($('#view'), loose, {parks});
initCarousel(); initWorld();

/* open media */
root.addEventListener('click', e => {
  const c = e.target.closest('.clip'); if (c){ const i = secPhotos.findIndex(p => p.id === c.dataset.id); DC.lightbox(secPhotos, Math.max(0, i), {parks}); return; }
  const o = e.target.closest('[data-open]'); if (o && !o.closest('a')){ const i = secPhotos.findIndex(p => p.id === o.dataset.open); if (i >= 0) DC.lightbox(secPhotos, i, {parks}); }
  if (e.target.closest('[data-showall]')) DC.slideshow(secPhotos, 0, {parks});
});
})().catch(e => { console.error(e); document.getElementById('secroot').innerHTML = '<section class="sec"><div class="wrap"><p class="derr">This section could not be loaded. Please try again.</p></div></section>'; });
