/* Road atlas page: map + filters, Suggest a ride, Rides near me, Surprise me, patch wall, rider log, ride builder. */
(async function(){
'use strict';
const {$, $$, esc, toast, modal} = DC; const M = window.MOTO;
const Q = new URLSearchParams(location.search);
const NOWM = new Date().getMonth() + 1;
const [R, S, parks] = await Promise.all([M.rides(), M.session(), DC.data.parks().catch(() => [])]);
const byId = new Map(R.map(r => [r.id, r]));
let D = await M.myData(S); let T = M.totals(R, D.log, D.mine);
const natl = parks.filter(p => p.kind === 'national' && p.lat != null).sort((a, b) => a.name.localeCompare(b.name));
const pname = new Map(parks.map(p => [p.code, p]));
document.body.classList.toggle('is-admin', S.admin);
$$('[data-admin-only]').forEach(el => el.hidden = !S.admin);
$('[data-signin]').hidden = S.admin;

/* ---------- odometer ---------- */
function gauges(){ T = M.totals(R, D.log, D.mine); DC.odo($('[data-odo]'), T.mi.toLocaleString()); $('[data-ridden]').textContent = T.ridden.size; $('[data-patches]').textContent = T.patches; $('[data-wish]').textContent = T.wish.size; }
DC.whenSeen ? DC.whenSeen($('[data-odo]'), gauges) : gauges();

/* ---------- cards ---------- */
const status = r => r.custom ? 'mine' : T.ridden.has(r.id) ? 'ridden' : T.wish.has(r.id) ? 'wish' : '';
const href = r => r.custom ? `ride.html?c=${r.id}` : `ride-${r.id}.html`;
function card(r, extra = ''){
  const ph = r.ph && r.ph[0]; const s = r.months ? M.season(r) : null; const st = status(r);
  return `<li class="rc${r.custom ? ' mine' : ''}"><a href="${href(r)}">${ph ? `<img src="${esc(ph.t)}" alt="${esc(ph.cap)}" loading="lazy" width="330" height="220">` : `<span class="noimg">${M.sketch(r._line, {w: 330, h: 220, stroke: '#e8793a', sw: 4, pad: 28})}</span>`}
<span class="rc-ins" aria-hidden="true">${M.sketch(r._line, {w: 70, h: 50, stroke: '#1b1a16', sw: 2.4, pad: 5})}</span>${st ? `<span class="rc-tag ${st}">${st === 'ridden' ? '✓ Ridden' : st === 'wish' ? '☆ Wishlist' : 'My ride'}</span>` : ''}
<span class="rc-b"><b>${esc(r.name)}</b><span class="mono">${esc(r.custom ? (r.ridden_on ? DC.fdate(r.ridden_on) : 'Dale\'s own ride') : r.sub)}</span>
<span class="rc-s"><span>${M.miles(r)} mi</span>${r.tw ? M.twm(r.tw) : ''}${r.states ? `<span>${esc(r.states.join(' · '))}</span>` : ''}</span>
${s ? `<span class="rc-season ${s.cls}">${s.open ? (s.best ? 'Prime season now' : 'Open this month') : 'Closed for the season'}</span>` : ''}${extra}</span></a></li>`; }

/* ---------- atlas map ---------- */
const amap = DC.baseMap($('#atmap')); const small = innerWidth < 700;
amap.setView([38.6, -96.5],  small ? 3 : 4);
const lines = new Map();
function addLine(r){ const cs = L.polyline(r._line, {color: '#14100b', weight: 8, opacity: .55, interactive: false}).addTo(amap); const pl = L.polyline(r._line, Object.assign({}, M.lineStyle(r), {interactive: true})).addTo(amap); const hit = L.polyline(r._line, {weight: 16, opacity: 0, interactive: true}).addTo(amap);
  const pop = () => `<div class="pop rpop">${r.ph && r.ph[0] ? `<img src="${esc(r.ph[0].t)}" alt="">` : ''}<h4>${esc(r.name)}</h4><p>${M.miles(r)} mi${r.tw ? ' · ' + M.TW[r.tw] : ''}${r.months ? ' · ' + esc(M.monthsTxt(r.months)) : ''}</p><a href="${href(r)}">Open the ride ▸</a></div>`;
  [pl, hit].forEach(x => { x.bindPopup(pop, {maxWidth: 240}); x.on('mouseover', () => pl.setStyle({weight: 7})); x.on('mouseout', () => pl.setStyle({weight: M.lineStyle(r).weight})); });
  lines.set(r.id, [cs, pl, hit]); }
R.forEach(addLine); D.mine.forEach(addLine);

/* ---------- filters ---------- */
const F = $('[data-filters]');
const pOpts = natl.map(p => `<option value="${esc(p.code)}">${esc(p.name)}</option>`).join('');
F.park.insertAdjacentHTML('beforeend', pOpts); $('[data-sg-park]').insertAdjacentHTML('beforeend', pOpts);
if (Q.get('region')) F.region.value = Q.get('region'); if (Q.get('park')) F.park.value = Q.get('park');
let nearPt = null, shown = 24;
function scenOk(r, keys){ return !keys.length || keys.some(k => (M.SCEN[k] || [k]).some(t => (r.scen || []).includes(t))); }
function lenOk(r, v){ return !v || (v === 's' ? r.mi < 50 : v === 'm' ? r.mi >= 50 && r.mi <= 150 : r.mi > 150); }
function twOk(r, v){ return !v || (v === '1' ? r.tw <= 2 : r.tw >= +v); }
function filtered(){ const q = F.q.value.trim().toLowerCase(), reg = F.region.value, st = F.state.value, pk = F.park.value, op = F.open.value, lg = F.log.value;
  const all = R.concat(reg || st || pk || op ? [] : D.mine);
  return all.filter(r => (!q || [r.name, r.sub, r.frm, r.to, (r.states || []).join(' '), (r.hl || []).join(' '), r.notes].join(' ').toLowerCase().includes(q))
    && (!reg || r.region === reg) && (!st || (r.states || []).includes(st)) && lenOk(r, F.len.value) && twOk(r, F.tw.value)
    && (!pk || (r.near || []).some(n => n.c === pk)) && (!op || !r.months || r.months.includes(op === 'now' ? NOWM : +op.slice(1)))
    && (!lg || (lg === 'ridden' ? status(r) === 'ridden' || r.custom : lg === 'wish' ? status(r) === 'wish' : !status(r)))); }
function render(fit){ let list = filtered(); const ids = new Set(list.map(r => r.id));
  lines.forEach((ls, id) => { const on = ids.has(id); ls.forEach(x => on ? x.addTo(amap) : x.remove()); });
  if (nearPt) list = list.map(r => Object.assign(r, {_d: M.nearest([nearPt.lat, nearPt.lng], r._line).d})).sort((a, b) => a._d - b._d);
  $('[data-count]').textContent = `${list.length} ride${list.length === 1 ? '' : 's'}${nearPt ? ' · closest first' : ''}`;
  $('[data-list]').innerHTML = list.length ? `<ol class="rc-list">${list.slice(0, shown).map(r => card(r, nearPt ? `<span class="rc-d mono">${Math.round(r._d)} mi away</span>` : '')).join('')}</ol>${list.length > shown ? `<button class="btn ghost more" data-more>Show ${Math.min(24, list.length - shown)} more</button>` : ''}` : '<p class="empty">No rides match. Loosen a filter or two.</p>';
  if (fit && list.length){ const b = L.latLngBounds(list.flatMap(r => [r._line[0], r._line[r._line.length - 1]])); amap.fitBounds(b.pad(.15), {maxZoom: 9}); }
  const u = new URL(location); ['region', 'park'].forEach(k => F[k].value ? u.searchParams.set(k, F[k].value) : u.searchParams.delete(k)); history.replaceState(null, '', u); }
F.addEventListener('input', DC.debounce ? DC.debounce(() => { shown = 24; render(true); }, 200) : () => { shown = 24; render(true); });
F.addEventListener('change', () => { shown = 24; render(true); });
$('[data-list]').addEventListener('click', e => { if (e.target.closest('[data-more]')){ shown += 24; render(false); } });
render(!!(F.region.value || F.park.value));
$$('.rg').forEach(b => b.onclick = () => { const on = F.region.value !== b.dataset.region; F.region.value = on ? b.dataset.region : ''; $$('.rg').forEach(x => x.setAttribute('aria-pressed', x === b && on)); shown = 24; render(true); $('#atlas').scrollIntoView({behavior: DC.RM ? 'auto' : 'smooth'}); });
if (F.region.value) $$('.rg').forEach(x => x.setAttribute('aria-pressed', x.dataset.region === F.region.value));

/* ---------- near me ---------- */
let meMark = null;
function locate(){ return new Promise((res, rej) => { if (!navigator.geolocation) return rej(new Error('This browser cannot share a location.')); navigator.geolocation.getCurrentPosition(p => res({lat: p.coords.latitude, lng: p.coords.longitude, name: 'Your location'}), () => rej(new Error('Location is turned off. Type a place instead.')), {timeout: 12000, maximumAge: 600000}); }); }
$('[data-near]').onclick = async () => { try { toast('Finding you…'); nearPt = await locate(); } catch(e){ toast(e.message); return; }
  if (meMark) meMark.remove(); meMark = L.circleMarker([nearPt.lat, nearPt.lng], {radius: 9, color: '#f3ead7', fillColor: '#e8793a', fillOpacity: 1, weight: 3}).addTo(amap).bindPopup('You are here');
  F.region.value = ''; render(false); const top = filtered().map(r => M.nearest([nearPt.lat, nearPt.lng], r._line)).sort((a, b) => a.d - b.d).slice(0, 5);
  amap.fitBounds(L.latLngBounds([[nearPt.lat, nearPt.lng], ...top.map(t => t.at)]).pad(.2), {maxZoom: 9}); };

/* ---------- surprise me ---------- */
function surprise(){ const pool = filtered().filter(r => !r.months || r.months.includes(NOWM)); const list = pool.length ? pool : R; const r = list[Math.floor(Math.random() * list.length)]; const s = r.months ? M.season(r) : null;
  const m = modal(`<div class="surp"><p class="kicker mono">The road captain says</p><h2>${esc(r.name)}</h2>${r.ph && r.ph[0] ? `<img src="${esc(r.ph[0].m)}" alt="${esc(r.ph[0].cap)}">` : ''}<p>${esc(r.desc || r.notes || '')}</p><p class="mono">${M.miles(r)} mi · ${r.tw ? M.TW[r.tw] + ' · ' : ''}${esc((r.states || []).join(', '))}${s ? ' · ' + esc(s.txt) : ''}</p><div class="b-acts"><a class="btn sign" href="${href(r)}">Open the ride ▸</a><button class="btn ghost" data-again>🎲 Spin again</button></div></div>`, {label: 'Surprise ride'});
  $('[data-again]', m.el).onclick = () => { m.close(); surprise(); }; }
$$('[data-surprise]').forEach(b => b.onclick = surprise);
window.__MOTO = {R, D, S, render, amap, gauges, lines, addLine, byId, refresh: async () => { D = await M.myData(S); window.__MOTO.D = D; gauges(); lines.forEach((ls, id) => { if (!byId.has(id)){ ls.forEach(x => x.remove()); lines.delete(id); } }); D.mine.forEach(addLine); render(false); drawPatches(); drawLog(); }};

/* ---------- Suggest a ride ---------- */
const SG = $('[data-sg]'); SG.month.value = NOWM; let origin = null, sgmap = null, sgLayer = null, picking = false;
function ensureSgMap(){ $('[data-sg-out]').hidden = false; if (sgmap) return sgmap; sgmap = DC.baseMap($('#sgmap')); sgmap.setView([39.5, -98.5], 4); sgLayer = L.layerGroup().addTo(sgmap);
  sgmap.on('click', e => { if (!picking) return; picking = false; $('#sgmap').classList.remove('picking'); setOrigin({lat: e.latlng.lat, lng: e.latlng.lng, name: `the spot you picked (${e.latlng.lat.toFixed(3)}, ${e.latlng.lng.toFixed(3)})`}); });
  return sgmap; }
function setOrigin(o){ origin = o; $('[data-sg-at]').innerHTML = `<span class="dot"></span>Rides near ${esc(o.name)}`; suggest(); }
function fitScore(r, o, prefs){ const n = M.nearest([o.lat, o.lng], r._line); const why = [], warn = []; let sc = 0;
  const d = n.d; sc += 40 * Math.max(0, 1 - d / prefs.radius);
  why.push(d < 2 ? 'Starts right where you are' : `${Math.round(d)} mi from ${o.name.split(',')[0].replace(/^the spot you picked.*/, 'your spot')} to the nearest point`);
  if (prefs.len){ const ok = lenOk(r, prefs.len); sc += ok ? 18 : 0; if (ok) why.push({s: 'Short ride', m: 'Half-day length', l: 'A full day in the saddle'}[prefs.len] + `: ${M.miles(r)} mi`); } else sc += 9;
  if (prefs.tw){ const ok = twOk(r, prefs.tw); const t = r.tw || 2; sc += ok ? 18 : Math.max(0, 10 - 4 * Math.abs(t - +prefs.tw)); if (ok) why.push(`${M.TW[t]} (${t}/5 on the twist meter)`); } else sc += 9;
  if (prefs.scen.length){ const hit = prefs.scen.filter(k => scenOk(r, [k])); sc += 15 * hit.length / prefs.scen.length; if (hit.length) why.push('Scenery: ' + hit.map(k => M.SCENL[k]).join(', ')); } else sc += 7;
  if (r.months){ const s = M.season(r, prefs.month); if (!s.open){ sc -= 30; warn.push(s.txt); } else if (s.best){ sc += 8; why.push(`${M.MONL[prefs.month - 1]} is prime season`); } else sc += 4; if (r.warn) warn.push(r.warn); }
  if (r.custom) why.push('One of your own rides');
  else if (T.ridden.has(r.id)) why.push('You have ridden this one. Worth a repeat?'); else if (T.wish.has(r.id)){ sc += 5; why.push('On your wishlist'); }
  return {r, d, at: n.at, sc: Math.round(Math.max(0, Math.min(100, sc))), why, warn}; }
function suggest(){ if (!origin) return; const fd = new FormData(SG); const prefs = {radius: +fd.get('radius'), len: fd.get('len'), tw: fd.get('tw'), month: +fd.get('month'), scen: fd.getAll('scen')};
  let res = R.concat(D.mine).map(r => fitScore(r, origin, prefs)); const inR = res.filter(x => x.d <= prefs.radius); const far = !inR.length;
  res = (far ? res.sort((a, b) => a.d - b.d).slice(0, 5) : inR.sort((a, b) => b.sc - a.sc || a.d - b.d).slice(0, 12));
  ensureSgMap(); sgLayer.clearLayers(); const o = L.circleMarker([origin.lat, origin.lng], {radius: 10, color: '#f3ead7', weight: 3, fillColor: '#e8793a', fillOpacity: 1}).addTo(sgLayer).bindPopup(esc(origin.name));
  res.forEach((x, i) => { L.polyline(x.r._line, Object.assign({}, M.lineStyle(x.r), {weight: 5})).addTo(sgLayer).bindPopup(`<div class="pop"><h4>${i + 1}. ${esc(x.r.name)}</h4><a href="${href(x.r)}">Open the ride ▸</a></div>`);
    L.marker(x.r._line[0], {icon: L.divIcon({className: '', html: `<span class="sg-num">${i + 1}</span>`, iconSize: [26, 26], iconAnchor: [13, 13]})}).addTo(sgLayer); });
  sgmap.invalidateSize(); sgmap.fitBounds(L.latLngBounds([[origin.lat, origin.lng], ...res.flatMap(x => [x.r._line[0], x.at])]).pad(.15), {maxZoom: 10});
  $('[data-sg-list]').innerHTML = (far ? `<li class="sg-far">Nothing within ${prefs.radius} miles yet. Here are the closest roads in the atlas.</li>` : '') + res.map((x, i) => { const r = x.r; const parks = (r.near || []).slice(0, 3);
    return `<li class="sg-r"><span class="sg-rank" aria-hidden="true">${i + 1}</span><div class="sg-ins">${M.sketch(r._line, {w: 110, h: 80, stroke: M.lineStyle(r).color, sw: 3})}</div>
<div class="sg-b"><h3><a href="${href(r)}">${esc(r.name)}</a></h3><p class="mono">${M.miles(r)} mi${r.hrs ? ' · about ' + M.hrs(r.hrs) : ''}${r.tw ? ' · ' : ''}${r.tw ? M.twm(r.tw) : ''}${far ? '' : ` · <b class="fit">${x.sc}% fit</b>`}</p>
<ul class="why">${x.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>${x.warn.length ? `<ul class="warn">${x.warn.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
${parks.length ? `<p class="sg-parks mono">Parks nearby: ${parks.map(p => `<a href="park.html?p=${esc(p.c)}">${esc(p.s || p.n)}</a>`).join(' · ')}</p>` : ''}
<div class="sg-acts"><a class="btn sign sm" href="${esc(r.gm || M.gmapsLine(r._line, r.loop))}" target="_blank" rel="noopener">Open in Google Maps ↗</a><a class="btn ghost sm" href="${esc(M.gmapsFrom(origin, r))}" target="_blank" rel="noopener">Directions to the start ↗</a><a class="btn ghost sm" href="${href(r)}">Details ▸</a></div></div></li>`; }).join('');
  $('[data-sg-out]').scrollIntoView({behavior: DC.RM ? 'auto' : 'smooth', block: 'start'}); }
SG.onsubmit = async e => { e.preventDefault(); const q = SG.q.value.trim(); if (!q){ SG.q.focus(); return; }
  const pk = natl.find(p => p.name.toLowerCase() === q.toLowerCase() || (p.short_name || '').toLowerCase() === q.toLowerCase()); if (pk) return setOrigin({lat: pk.lat, lng: pk.lng, name: pk.name});
  $('[data-sg-at]').textContent = 'Looking that up…'; try { const g = await M.geocode(q); if (!g){ $('[data-sg-at]').textContent = `Couldn't find "${q}". Try adding the state, like "Asheville, NC".`; return; } setOrigin(g); } catch(err){ $('[data-sg-at]').textContent = err.message; } };
SG.addEventListener('change', e => { if (e.target.name !== 'q' && origin) suggest(); });
$('[data-sg-loc]').onclick = async () => { $('[data-sg-at]').textContent = 'Finding you…'; try { setOrigin(await locate()); } catch(e){ $('[data-sg-at]').textContent = e.message; } };
$('[data-sg-home]').onclick = () => setOrigin(Object.assign({}, M.HOME));
$('[data-sg-pick]').onclick = () => { ensureSgMap(); picking = true; $('#sgmap').classList.add('picking'); $('[data-sg-at]').textContent = 'Tap the map where you will be.'; sgmap.invalidateSize(); $('#sgmap').scrollIntoView({behavior: DC.RM ? 'auto' : 'smooth', block: 'center'}); };
$('[data-sg-park]').onchange = e => { const p = natl.find(x => x.code === e.target.value); if (p) setOrigin({lat: p.lat, lng: p.lng, name: p.name}); };
if (Q.get('near')){ const m = Q.get('near').match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/); const place = Q.get('place') || '';
  if (m){ SG.q.value = place; setOrigin({lat: +m[1], lng: +m[2], name: place || 'that spot'}); } else { SG.q.value = Q.get('near'); SG.requestSubmit ? SG.requestSubmit() : SG.onsubmit(new Event('submit')); } }

/* ---------- patch wall ---------- */
function drawPatches(){ const earned = R.filter(r => T.ridden.has(r.id)); const rest = R.filter(r => !T.ridden.has(r.id));
  $('[data-pw]').innerHTML = D.mine.concat(earned, rest).map(r => `<a class="pw-i${r.custom || T.ridden.has(r.id) ? ' on' : ''}" href="${href(r)}" title="${esc(r.name)}">${M.patch(r, {earned: r.custom || T.ridden.has(r.id), size: 110})}<span class="sr">${esc(r.name)}${r.custom || T.ridden.has(r.id) ? ', ridden' : ', not ridden yet'}</span></a>`).join('');
  $('[data-pw-count]').textContent = `${T.ridden.size + D.mine.length} sewn on · ${R.length - T.ridden.size} to go`; }
drawPatches();

/* ---------- rider log ---------- */
let tab = 'ridden'; let allPhotos = [];
if (S.admin) M.myPhotos(S.sb).then(p => { allPhotos = p; drawLog(); }); else DC.data.photos().then(p => { allPhotos = p; drawLog(); }).catch(() => {});
M.bikes(S, D.log, D.mine);
const starsTxt = n => n ? `<span class="st" aria-label="${n} of 5 stars">${'★'.repeat(n)}<span aria-hidden="true">${'☆'.repeat(5 - n)}</span></span>` : '';
function entry(l){ const r = byId.get(l.ride_id); if (!r) return ''; const ph = M.photoUrls(l, allPhotos);
  return `<li class="le"><div class="le-p">${M.patch(r, {earned: l.status === 'ridden', size: 84})}</div><div class="le-b"><h3><a href="${href(r)}">${esc(r.name)}</a></h3>
<p class="mono">${l.status === 'ridden' ? (l.ridden_on ? DC.fdate(l.ridden_on) : 'Ridden') : 'Wishlist'}${l.bike ? ' · ' + esc(l.bike) : ''} · ${M.miles(r)} mi ${starsTxt(l.rating)}${S.admin ? ` · <span class="vis">${l.visibility === 'public' ? 'Public' : 'Private'}</span>` : ''}</p>
${l.notes ? `<p class="le-n">${esc(l.notes)}</p>` : ''}${ph.length ? `<div class="le-ph">${ph.slice(0, 6).map(p => `<a href="${esc(p.l)}" target="_blank" rel="noopener"><img src="${esc(p.t)}" alt="${esc(p.cap || 'Ride photo')}" loading="lazy"></a>`).join('')}</div>` : ''}
${S.admin ? `<div class="le-a"><button class="btn ghost sm" data-edit-log="${l.id}">Edit</button>${l.status === 'wishlist' ? `<button class="btn ghost sm" data-ridden="${l.id}">✓ I rode it</button>` : ''}</div>` : ''}</div></li>`; }
function mineEntry(c){ const ph = M.photoUrls(c, allPhotos);
  return `<li class="le"><div class="le-p">${M.patch(c, {earned: true, size: 84})}</div><div class="le-b"><h3><a href="${href(c)}">${esc(c.name)}</a></h3>
<p class="mono">${c.ridden_on ? DC.fdate(c.ridden_on) : 'Undated'}${c.bike ? ' · ' + esc(c.bike) : ''} · ${M.miles(c)} mi · ${c.source === 'gpx' ? 'GPX track' : 'Mapped by hand'} ${starsTxt(c.rating)}${S.admin ? ` · <span class="vis">${c.visibility === 'public' ? 'Public' : 'Private'}</span>` : ''}</p>
${c.notes ? `<p class="le-n">${esc(c.notes)}</p>` : ''}${ph.length ? `<div class="le-ph">${ph.slice(0, 6).map(p => `<a href="${esc(p.l)}" target="_blank" rel="noopener"><img src="${esc(p.t)}" alt="Ride photo" loading="lazy"></a>`).join('')}</div>` : ''}
${S.admin ? `<div class="le-a"><button class="btn ghost sm" data-edit-mine="${c.id}">Edit</button><a class="btn ghost sm" href="${esc(M.gmapsLine(c._line, false))}" target="_blank" rel="noopener">Google Maps ↗</a></div>` : ''}</div></li>`; }
function drawLog(){ const rid = D.log.filter(l => l.status === 'ridden'), wish = D.log.filter(l => l.status === 'wishlist');
  $$('[data-lt]').forEach(b => { const n = {ridden: rid.length, wish: wish.length, mine: D.mine.length}[b.dataset.lt]; b.innerHTML = {ridden: 'Ridden', wish: 'Wishlist', mine: 'My rides'}[b.dataset.lt] + ` <span class="mono">${n}</span>`; b.setAttribute('aria-selected', b.dataset.lt === tab); });
  const list = tab === 'ridden' ? rid.map(entry) : tab === 'wish' ? wish.map(entry) : D.mine.map(mineEntry);
  const empty = S.admin ? {ridden: 'No rides logged yet. Open any ride and tap "Log this ride," or use the ✓ on a wishlist ride.', wish: 'Nothing on the wishlist. Tap "Add to wishlist" on any ride.', mine: 'No rides of your own yet. Tap "Map my own ride" or import a GPX file.'}[tab] : 'Dale hasn\'t shared any rides here yet.';
  $('[data-log]').innerHTML = list.length ? `<ol class="lg-list">${list.join('')}</ol>` : `<p class="empty">${empty}</p>`; }
drawLog();
$$('[data-lt]').forEach(b => b.onclick = () => { tab = b.dataset.lt; drawLog(); });
$('[data-log]').addEventListener('click', async e => { const el = e.target.closest('[data-edit-log],[data-ridden],[data-edit-mine]'); if (!el) return;
  if (el.dataset.editMine) return openBuilder(D.mine.find(c => c.id === el.dataset.editMine));
  const l = D.log.find(x => x.id === (el.dataset.editLog || el.dataset.ridden)); if (!l) return;
  M.logModal(S, byId.get(l.ride_id), el.dataset.ridden ? Object.assign({}, l, {status: 'ridden'}) : l, {onSaved: () => window.__MOTO.refresh()}); });

/* ---------- ride builder: tap waypoints, snap to roads, or import GPX ---------- */
let bmap = null, B = null, bLayer = null, seq = 0;
function bUpdate(){ const mi = M.len(B.line); $('[data-b-mi]').textContent = `${mi.toFixed(1)} mi${B.line.length > 1 ? (B.snapped ? ' · on roads' : B.source === 'gpx' ? ' · GPX track' : ' · straight lines') : ''}`; bLayer.clearLayers();
  if (B.line.length > 1) L.polyline(B.line, {color: '#e8793a', weight: 5, dashArray: B.snapped || B.source === 'gpx' ? null : '6 6'}).addTo(bLayer);
  if (B.source !== 'gpx') B.wp.forEach((p, i) => { const mk = L.marker(p, {draggable: true, icon: L.divIcon({className: '', html: `<span class="b-pin">${i + 1}</span>`, iconSize: [26, 26], iconAnchor: [13, 13]})}).addTo(bLayer);
    mk.on('dragend', () => { const ll = mk.getLatLng(); B.wp[i] = [ll.lat, ll.lng]; route(); }); mk.on('click', () => { B.wp.splice(i, 1); route(); }); }); }
async function route(){ const my = ++seq; if (B.source === 'gpx'){ bUpdate(); return; } if (B.wp.length < 2){ B.line = B.wp.slice(); B.snapped = false; bUpdate(); return; }
  B.line = B.wp.slice(); B.snapped = false; bUpdate();
  if ($('[data-snap]').checked){ try { const parts = []; for (let i = 0; i < B.wp.length - 1; i += 24) parts.push(B.wp.slice(i, i + 25)); let line = [];
      for (const p of parts){ const r = await M.osrm(p); line = line.concat(line.length ? r.line.slice(1) : r.line); } if (my !== seq) return; B.line = line; B.snapped = true; bUpdate(); }
    catch(e){ if (my !== seq) return; toast('Road snapping is busy, so the line is straight for now.'); } } }
function openBuilder(c, gpx){ const sec = $('#builder'); sec.hidden = false; const f = $('[data-b-form]'); f.reset();
  B = c ? {id: c.id, wp: (c.waypoints || []).slice(), line: c._line.slice(), source: c.source, snapped: c.snapped, photos: {ids: new Set(c.photo_ids || []), uploads: (c.uploads || []).slice()}}
        : {id: null, wp: [], line: [], source: 'drawn', snapped: false, photos: {ids: new Set(), uploads: []}};
  if (gpx){ B.source = 'gpx'; B.line = M.simplify(gpx.line, 0.00004); B.wp = [B.line[0], B.line[B.line.length - 1]]; f.name.value = gpx.name || ''; f.ridden_on.value = gpx.date || ''; }
  if (c){ f.name.value = c.name; f.ridden_on.value = c.ridden_on || ''; f.bike.value = c.bike || ''; f.notes.value = c.notes || ''; f.public.checked = c.visibility === 'public'; if (c.rating) f.querySelector(`[name=rating][value="${c.rating}"]`).checked = true; }
  $('[data-b-title]').textContent = c ? 'Edit my ride' : gpx ? 'Imported ride' : 'Map my own ride'; $('[data-b-del]').hidden = !c;
  M.picker($('[data-b-photos]'), S.sb, B.photos);
  if (!bmap){ bmap = DC.baseMap($('#bmap')); bmap.setView([M.HOME.lat, M.HOME.lng], 9); bLayer = L.layerGroup().addTo(bmap);
    bmap.on('click', e => { if (B.source === 'gpx') return toast('This ride came from a GPX file, so its line stays as recorded.'); B.wp.push([e.latlng.lat, e.latlng.lng]); route(); }); }
  sec.scrollIntoView({behavior: DC.RM ? 'auto' : 'smooth'}); setTimeout(() => { bmap.invalidateSize(); if (B.line.length > 1) bmap.fitBounds(L.latLngBounds(B.line).pad(.2)); bUpdate(); }, 350); }
$('[data-new-ride]') && ($('[data-new-ride]').onclick = () => openBuilder(null));
$('[data-gpx]') && ($('[data-gpx]').onclick = () => $('[data-gpx-file]').click());
$('[data-gpx-file]') && ($('[data-gpx-file]').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { openBuilder(null, M.gpx(await f.text())); toast('GPX loaded: check the name and save.'); } catch(err){ toast(err.message); } });
$('[data-undo]').onclick = () => { if (B.source === 'gpx') return; B.wp.pop(); route(); };
$('[data-clearpts]').onclick = () => { B.wp = []; B.line = []; B.source = 'drawn'; B.snapped = false; route(); };
$('[data-b-loop]').onclick = () => { if (B.source === 'gpx' || B.wp.length < 2) return; B.wp.push(B.wp[0]); route(); };
$('[data-snap]').onchange = route;
$('[data-b-cancel]').onclick = () => { $('#builder').hidden = true; $('#log').scrollIntoView(); };
$('[data-b-form]').onsubmit = async e => { e.preventDefault(); if (!S.admin) return toast('Sign in at the Ranger station first.'); if (B.line.length < 2) return toast('Tap at least two points on the map, or import a GPX file.');
  const fd = new FormData(e.target); const line = B.line.length > 3000 ? M.simplify(B.line, 0.00008) : B.line;
  const row = {name: fd.get('name').trim(), line: M.encode(line), waypoints: B.wp.map(p => [+p[0].toFixed(5), +p[1].toFixed(5)]), source: B.source, snapped: !!B.snapped, miles: +M.len(B.line).toFixed(1),
    ridden_on: fd.get('ridden_on') || null, bike: (fd.get('bike') || '').trim() || null, notes: (fd.get('notes') || '').trim() || null, rating: fd.get('rating') ? +fd.get('rating') : null,
    photo_ids: [...B.photos.ids], uploads: B.photos.uploads, twist: M.twOf(M.degPerMile(B.line)), visibility: fd.get('public') ? 'public' : 'private', updated_at: new Date().toISOString()};
  const q = B.id ? S.sb.from('custom_rides').update(row).eq('id', B.id).select() : S.sb.from('custom_rides').insert(row).select();
  const {error} = await q; if (error) return toast('Could not save: ' + error.message);
  toast('Ride saved. Patch sewn on.'); $('#builder').hidden = true; tab = 'mine'; await window.__MOTO.refresh(); $('#log').scrollIntoView(); };
$('[data-b-del]').onclick = async () => { if (!B.id || !confirm('Delete this ride for good?')) return; const {error} = await S.sb.from('custom_rides').delete().eq('id', B.id); if (error) return toast('Could not delete: ' + error.message); toast('Ride deleted.'); $('#builder').hidden = true; await window.__MOTO.refresh(); };
if (S.admin && Q.get('new') === '1') openBuilder(null);
})();
