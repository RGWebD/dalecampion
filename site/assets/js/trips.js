/* Trip planner: pick parks, order them, estimate the drive, open in Google Maps. Dale can save trips (owner-only via RLS). */
(async function(){
'use strict';
const {$, $$, esc, C, fdate, frange, toast, modal} = DC;
const Q = new URLSearchParams(location.search);
const today = new Date().toISOString().slice(0, 10);
const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'trip';

/* who is looking: Dale (signed in on the dashboard) or a visitor */
let sb = null, admin = false;
if (window.supabase){
  sb = supabase.createClient(C.url, C.anon, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: false}});
  try { const {data: {session}} = await sb.auth.getSession(); if (session){ const r = await sb.rpc('is_admin'); admin = r.data === true; } } catch(e){}
}
const [parks, visits] = await Promise.all([DC.data.parks(), DC.data.visits()]);
let trips = [];
async function loadTrips(){ trips = admin ? ((await sb.from('trips').select('*').order('start_date', {ascending: true, nullsFirst: false}).order('created_at', {ascending: false})).data || []) : await DC.data.trips().catch(() => []); }
await loadTrips();
const aslug = new Map((await (admin ? sb.from('albums').select('id,slug').then(r => r.data || []) : DC.data.albums().catch(() => []))).map(a => [a.id, a.slug]));
const PK = new Map(parks.map(p => [p.id, p])), byCode = new Map(parks.map(p => [p.code, p]));
const stamped = new Set(visits.map(v => v.park_id));

/* planner state */
const DRAFT = 'dc-plan';
let T = {id: null, title: '', start_date: '', end_date: '', notes: '', visibility: 'private', status: 'planned', album_id: null, stops: []};
function draft(){ if (!T.id) try { localStorage.setItem(DRAFT, JSON.stringify(T.stops)); } catch(e){} }
try { const d = JSON.parse(localStorage.getItem(DRAFT) || '[]'); if (Array.isArray(d)) T.stops = d.filter(id => PK.has(id)); } catch(e){}

/* geometry */
const R = 3958.8, rad = x => x * Math.PI / 180;
function hav(a, b){ const dl = rad(b.lat - a.lat), dg = rad(b.lng - a.lng); const h = Math.sin(dl / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
function pathLen(ids){ let s = 0; for (let i = 1; i < ids.length; i++) s += hav(PK.get(ids[i - 1]), PK.get(ids[i])); return s; }
function optimize(ids){ // keep the first stop, nearest-next, then 2-opt
  if (ids.length < 3) return ids.slice();
  let rest = ids.slice(1), out = [ids[0]];
  while (rest.length){ const last = PK.get(out[out.length - 1]); let bi = 0, bd = Infinity; rest.forEach((id, i) => { const d = hav(last, PK.get(id)); if (d < bd){ bd = d; bi = i; } }); out.push(rest.splice(bi, 1)[0]); }
  let improved = true, guard = 0;
  while (improved && guard++ < 200){ improved = false;
    for (let i = 1; i < out.length - 1; i++) for (let k = i + 1; k < out.length; k++){
      const cand = out.slice(0, i).concat(out.slice(i, k + 1).reverse(), out.slice(k + 1));
      if (pathLen(cand) + 1e-6 < pathLen(out)){ out = cand; improved = true; }
    } }
  return out;
}
const fmi = m => Math.round(m).toLocaleString('en-US');
const fhr = s => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min`; };

/* Google Maps directions, split into parts of 10 stops (Google's URL limit is about 9 waypoints) */
const gplace = p => DC.gq(p);
function gmapsLinks(ids){
  const ps = ids.map(id => PK.get(id)); if (!ps.length) return [];
  if (ps.length === 1) return [{label: 'Open in Google Maps', href: DC.parkLinks(ps[0]).maps}];
  const parts = []; for (let i = 0; i < ps.length - 1; i += 9) parts.push(ps.slice(i, i + 10));
  return parts.map((g, n) => { const u = new URL('https://www.google.com/maps/dir/'); u.searchParams.set('api', '1'); u.searchParams.set('origin', gplace(g[0])); u.searchParams.set('destination', gplace(g[g.length - 1]));
    if (g.length > 2) u.searchParams.set('waypoints', g.slice(1, -1).map(gplace).join('|')); u.searchParams.set('travelmode', 'driving');
    return {label: parts.length > 1 ? `Google Maps · part ${n + 1} (stops ${n * 9 + 1}–${n * 9 + g.length})` : 'Open full route in Google Maps', href: u.toString()}; });
}

/* map */
let map, pins = new Map(), routeLayer, labels;
if (window.L){
  map = DC.baseMap($('#planmap')); map.fitBounds([[24.5, -125], [49.5, -66.5]]);
  routeLayer = L.layerGroup().addTo(map); labels = L.layerGroup().addTo(map);
  parks.forEach(p => {
    const m = L.marker([p.lat, p.lng], {icon: pinIcon(p), title: p.name, keyboard: true}).addTo(map);
    m.bindPopup(() => { const inT = T.stops.includes(p.id);
      return `<div class="pop"><h4>${esc(p.name)}</h4><p>${esc(p.states || '')} · ${p.kind === 'national' ? 'National park' : p.kind === 'state' ? 'State park' : 'Park'}${stamped.has(p.id) ? ' · stamped' : ''}</p><button class="btn sign sm pop-add" data-add="${p.id}">${inT ? '− Remove from trip' : '+ Add to trip'}</button><div class="plinks"><a href="park.html?p=${esc(p.code)}">Park page ▸</a>${DC.popLinks(p, {trip: false}).replace(/^<div class="plinks">|<\/div>$/g, '')}</div></div>`; });
    m.on('popupopen', e => { const b = e.popup.getElement().querySelector('[data-add]'); if (b) b.onclick = () => { toggle(p.id); m.closePopup(); }; });
    pins.set(p.id, m);
  });
}
function pinIcon(p, n){
  if (n) return L.divIcon({className: '', iconSize: [28, 28], iconAnchor: [14, 14], html: `<div class="tpin">${n}</div>`});
  const v = stamped.has(p.id);
  return L.divIcon({className: '', iconSize: [16, 16], iconAnchor: [8, 8], html: `<div class="ppin sm${v ? ' v' : ''}${p.kind !== 'national' ? ' s' : ''}"></div>`});
}

/* routing: OSRM public server (free, no key) with a straight-line fallback */
let rseq = 0, rinfo = null, rtimer;
async function route(ids){
  const my = ++rseq; rinfo = null;
  if (ids.length < 2) return;
  const coords = ids.map(id => { const p = PK.get(id); return p.lng.toFixed(5) + ',' + p.lat.toFixed(5); }).join(';');
  try {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 9000);
    const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=simplified&geometries=geojson`, {signal: ctl.signal}); clearTimeout(to);
    const j = await r.json(); if (my !== rseq) return;
    if (j.code !== 'Ok' || !j.routes || !j.routes[0]) throw new Error(j.code || 'no route');
    const rt = j.routes[0];
    // OSRM snaps to the nearest road; a leg that starts far off-road (islands, Alaska bush) is not drivable
    const snapMax = Math.max(...(j.waypoints || []).map(w => w.distance || 0));
    if (snapMax > 80000) throw new Error('off-road');
    rinfo = {legs: rt.legs.map(l => ({mi: l.distance / 1609.344, s: l.duration})), geo: rt.geometry.coordinates.map(c => [c[1], c[0]])};
  } catch(e){ if (my !== rseq) return; rinfo = {fail: true}; }
  draw(false);
}

/* drawing */
const ol = $('[data-stops]'), tot = $('[data-tot]');
function draw(reroute = true){
  const ids = T.stops; if (reroute){ rseq++; rinfo = null; }
  // stops list
  ol.innerHTML = ids.map((id, i) => { const p = PK.get(id); const leg = i ? legText(i - 1) : '';
    return `${leg}<li draggable="true" data-id="${id}"><span class="tnum" aria-hidden="true">${i + 1}</span><span class="tname" title="${esc(p.name)}"><b>${esc(p.short_name || p.name)}</b><small class="mono">${p.kind === 'national' ? 'National park' : p.kind === 'state' ? 'State park' : 'Park'} · ${esc(p.states || '')}${stamped.has(id) ? ' · stamped' : ''}</small></span><span class="tbtns"><button class="ib" data-up aria-label="Move ${esc(p.name)} earlier" ${i ? '' : 'disabled'}>▲</button><button class="ib" data-down aria-label="Move ${esc(p.name)} later" ${i < ids.length - 1 ? '' : 'disabled'}>▼</button><button class="ib x" data-rm aria-label="Remove ${esc(p.name)}">✕</button></span></li>`; }).join('')
    || `<li class="empty">No stops yet. Tap a park on the map, or search above.</li>`;
  // totals
  const sl = pathLen(ids);
  if (ids.length < 2) tot.innerHTML = ids.length ? '<p class="mono">Add another park to see the drive.</p>' : '';
  else if (!rinfo) tot.innerHTML = `<p><b>${ids.length} stops</b> · ≈ ${fmi(sl)} mi straight-line</p><p class="mono small">Working out the road miles…</p>`;
  else if (rinfo.fail) tot.innerHTML = `<p><b>${ids.length} stops</b> · ≈ ${fmi(sl)} mi</p><p class="mono small">Approximate straight-line miles between parks. Road routing wasn't available for this trip${ids.some(id => /HI|AK|AS|VI/.test(PK.get(id).states || '')) ? ' (some stops need a plane or a boat)' : ''}.</p>`;
  else { const mi = rinfo.legs.reduce((s, l) => s + l.mi, 0), sec = rinfo.legs.reduce((s, l) => s + l.s, 0);
    tot.innerHTML = `<p><b>${ids.length} stops</b> · about <b>${fmi(mi)} road miles</b> · ${fhr(sec)} behind the wheel</p><p class="mono small">Approximate driving miles from OpenStreetMap routing (OSRM), park center to park center. Times are without stops.</p>`; }
  // buttons
  $('[data-opt]').disabled = ids.length < 3; $('[data-rev]').disabled = ids.length < 2; $('[data-clear]').disabled = !ids.length;
  $('[data-go]').innerHTML = gmapsLinks(ids).map((l, i) => `<a class="btn ${i ? 'ghost' : 'sign'}" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('');
  // map
  if (map){
    routeLayer.clearLayers(); labels.clearLayers();
    pins.forEach((m, id) => { const n = ids.indexOf(id); m.setIcon(pinIcon(PK.get(id), n + 1 || 0)); m.setZIndexOffset(n >= 0 ? 1000 : 0); });
    if (ids.length > 1){
      const line = rinfo && rinfo.geo ? rinfo.geo : ids.map(id => [PK.get(id).lat, PK.get(id).lng]);
      L.polyline(line, {color: '#0d1714', weight: 7, opacity: .35, lineCap: 'round'}).addTo(routeLayer);
      L.polyline(line, {color: '#e8793a', weight: 4, opacity: .95, lineCap: 'round', dashArray: rinfo && rinfo.geo ? null : '2 9'}).addTo(routeLayer);
    }
  }
  saveBox();
  draft();
  if (reroute){ clearTimeout(rtimer); rtimer = setTimeout(() => route(ids.slice()), 350); }
}
function legText(i){
  const a = PK.get(T.stops[i]), b = PK.get(T.stops[i + 1]);
  const t = rinfo && rinfo.legs && rinfo.legs[i] ? `${fmi(rinfo.legs[i].mi)} mi · ${fhr(rinfo.legs[i].s)}` : `≈ ${fmi(hav(a, b))} mi straight-line`;
  return `<li class="leg" aria-hidden="true"><span class="mono">${t}</span></li>`;
}
function fit(){ if (!map || !T.stops.length) return; const b = L.latLngBounds(T.stops.map(id => [PK.get(id).lat, PK.get(id).lng])); map.flyToBounds(b.pad(.25), {maxZoom: 8, duration: DC.RM ? 0 : .8}); }
function toggle(id){ const i = T.stops.indexOf(id); if (i >= 0) T.stops.splice(i, 1); else { T.stops.push(id); toast(PK.get(id).name + ' added. Stop ' + T.stops.length + '.'); } draw(); }

/* stops list interactions */
ol.onclick = e => { const li = e.target.closest('li[data-id]'); if (!li) return; const id = li.dataset.id, i = T.stops.indexOf(id);
  if (e.target.closest('[data-rm]')){ T.stops.splice(i, 1); draw(); }
  else if (e.target.closest('[data-up]') && i > 0){ [T.stops[i - 1], T.stops[i]] = [T.stops[i], T.stops[i - 1]]; draw(); focusBtn(id, 'up'); }
  else if (e.target.closest('[data-down]') && i < T.stops.length - 1){ [T.stops[i + 1], T.stops[i]] = [T.stops[i], T.stops[i + 1]]; draw(); focusBtn(id, 'down'); }
  else if (e.target.closest('.tname') && pins.get(id)){ map.flyTo(pins.get(id).getLatLng(), 8, {duration: DC.RM ? 0 : .6}); }
};
function focusBtn(id, w){ const b = ol.querySelector(`li[data-id="${id}"] [data-${w}]`); if (b && !b.disabled) b.focus(); else { const o = ol.querySelector(`li[data-id="${id}"] [data-${w === 'up' ? 'down' : 'up'}]`); o && o.focus(); } }
let drag = null;
ol.addEventListener('dragstart', e => { drag = e.target.closest('li[data-id]'); if (drag){ drag.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; } });
ol.addEventListener('dragover', e => { if (!drag) return; e.preventDefault(); const over = e.target.closest('li[data-id]'); if (!over || over === drag) return; const r = over.getBoundingClientRect(); ol.insertBefore(drag, (e.clientY - r.top) > r.height / 2 ? over.nextSibling : over); });
ol.addEventListener('dragend', () => { if (!drag) return; drag.classList.remove('drag'); drag = null; T.stops = $$('li[data-id]', ol).map(li => li.dataset.id); draw(); });

$('[data-opt]').onclick = () => { const before = pathLen(T.stops); T.stops = optimize(T.stops); const after = pathLen(T.stops); draw(); toast(after < before - 1 ? `Re-ordered. About ${fmi(before - after)} fewer miles as the crow flies.` : 'Already in the shortest order.'); };
$('[data-rev]').onclick = () => { T.stops.reverse(); draw(); };
$('[data-clear]').onclick = () => { if (T.stops.length > 2 && !confirm('Clear every stop from this plan?')) return; T.stops = []; draw(); };

/* search */
const tq = $('[data-tq]'), tr = $('[data-tr]');
function results(){
  const q = tq.value.trim().toLowerCase(); if (!q){ tr.hidden = true; tr.innerHTML = ''; return; }
  const hits = parks.filter(p => (p.name + ' ' + (p.short_name || '') + ' ' + (p.states || '')).toLowerCase().includes(q)).slice(0, 8);
  tr.hidden = false;
  tr.innerHTML = hits.map(p => `<li><button data-pick="${p.id}"><b>${esc(p.name)}</b><small class="mono">${esc(p.states || '')}${p.kind !== 'national' ? ' · ' + (p.kind === 'state' ? 'state park' : 'added park') : ''}</small><span aria-hidden="true">${T.stops.includes(p.id) ? '✓ in trip' : '+ Add'}</span></button></li>`).join('') || '<li class="none mono">No park by that name. Dale can add it from the dashboard.</li>';
}
tq.oninput = results;
tq.onkeydown = e => { if (e.key === 'Enter'){ const b = tr.querySelector('[data-pick]'); if (b){ e.preventDefault(); b.click(); } } if (e.key === 'Escape'){ tq.value = ''; results(); } };
tr.onclick = e => { const b = e.target.closest('[data-pick]'); if (!b) return; const id = b.dataset.pick; if (!T.stops.includes(id)) toggle(id); else toast('Already in the trip.'); tq.value = ''; results(); tq.focus(); fit(); };

/* saved trips */
const cards = $('[data-trips]');
function stopNames(ids){ const n = ids.map(id => PK.get(id)).filter(Boolean).map(p => p.short_name || p.name); return n.length > 4 ? n.slice(0, 3).join(' → ') + ` → … → ${n[n.length - 1]}` : n.join(' → '); }
function drawCards(){
  const up = trips.filter(t => t.status !== 'done' && (!t.end_date || t.end_date >= today) && (!t.start_date || t.start_date >= '0'));
  const past = trips.filter(t => !up.includes(t));
  const card = t => `<article class="tcard${t.status === 'done' ? ' done' : ''}${T.id === t.id ? ' on' : ''}"><div class="tc-tag mono">${t.status === 'done' ? 'Done' : t.start_date && t.start_date < today ? 'On the road' : 'Planned'}${admin ? ` · ${t.visibility === 'public' ? 'Public' : 'Private'}` : ''}</div>
<h3>${esc(t.title)}</h3><p class="mono tc-d">${esc(frange(t.start_date, t.end_date) || 'Dates to be decided')}</p><p class="tc-s">${esc(stopNames(t.park_ids || [])) || 'No stops yet'}</p><p class="mono tc-m">${(t.park_ids || []).length} stops${t.miles ? ` · about ${fmi(t.miles)} mi` : ''}</p>${t.notes ? `<p class="tc-n">${esc(t.notes.length > 140 ? t.notes.slice(0, 140) + '…' : t.notes)}</p>` : ''}
<div class="tc-a"><button class="btn sign sm" data-open="${t.id}">${admin ? 'Open & edit' : 'See the route'}</button>${t.album_id && aslug.get(t.album_id) ? `<a class="btn ghost sm" href="album.html?a=${esc(aslug.get(t.album_id))}">See the album ▸</a>` : ''}${admin && t.album_id ? `<a class="btn ghost sm" href="dashboard.html?tab=upload&album=${t.album_id}">Add photos</a>` : ''}</div></article>`;
  cards.innerHTML = (up.length ? `<div class="tgrid">${up.map(card).join('')}</div>` : `<p class="sub">${admin ? 'No upcoming trips saved yet. Plan one below and hit Save.' : 'No upcoming trips posted yet. You can still play with the planner below.'}</p>`)
    + (past.length ? `<h3 class="tpast-h mono">Past trips</h3><div class="tgrid">${past.map(card).join('')}</div>` : '');
  $('[data-newtrip]').hidden = !admin;
}
cards.onclick = e => { const b = e.target.closest('[data-open]'); if (!b) return; openTrip(trips.find(t => t.id === b.dataset.open)); };
$('[data-newtrip]').onclick = () => { newTrip(); $('#planner').scrollIntoView({behavior: DC.RM ? 'auto' : 'smooth'}); };
function newTrip(){ T = {id: null, title: '', start_date: '', end_date: '', notes: '', visibility: 'private', status: 'planned', album_id: null, stops: []}; head(); draw(); drawCards(); }
function openTrip(t){
  if (!t) return;
  T = {id: t.id, title: t.title, start_date: t.start_date || '', end_date: t.end_date || '', notes: t.notes || '', visibility: t.visibility, status: t.status, album_id: t.album_id, stops: (t.park_ids || []).filter(id => PK.has(id))};
  head(); draw(); fit(); drawCards();
  history.replaceState(null, '', '?trip=' + t.id);
  $('#planner').scrollIntoView({behavior: DC.RM ? 'auto' : 'smooth'});
}
function head(){
  $('[data-pl-kicker]').textContent = T.id ? (T.status === 'done' ? 'Finished trip' : 'Saved trip') : 'Trip planner';
  $('[data-pl-title]').textContent = T.id ? T.title : 'Plan a trip';
  $('[data-pl-sub]').textContent = T.id ? [frange(T.start_date, T.end_date), T.notes].filter(Boolean).join(' · ') || 'Tap pins or search to change the stops.' : 'Tap pins on the map or search below to add stops. Drag them into order, or let the planner sort them by the shortest hop to the next park.';
}

/* Dale's save box */
function saveBox(){
  const el = $('[data-save]');
  if (!admin){ el.innerHTML = `<p class="mono small pl-vis">Planning is open to anyone. Only Dale can save trips; your plan stays on this device.</p>`; return; }
  if (el.dataset.for === (T.id || 'new') && el.firstChild){ return; }
  el.dataset.for = T.id || 'new';
  el.innerHTML = `<form class="pl-form" data-tf><p class="kicker mono">${T.id ? 'Edit this trip' : 'Save this trip'}</p>
<label>Trip name<input type="text" name="title" required maxlength="120" value="${esc(T.title)}" placeholder="e.g. Utah Mighty 5, spring"></label>
<div class="row2"><label>Leave<input type="date" name="start_date" value="${esc(T.start_date)}"></label><label>Home by<input type="date" name="end_date" value="${esc(T.end_date)}"></label></div>
<label>Notes<textarea name="notes" rows="3" placeholder="Campgrounds, permits, who's coming…">${esc(T.notes)}</textarea></label>
<label class="ck"><input type="checkbox" name="pub" ${T.visibility === 'public' ? 'checked' : ''}> Show this trip on the public Trips page</label>
<div class="pl-fa"><button class="btn sign" type="submit">${T.id ? 'Save changes' : 'Save trip'}</button>${T.id ? `<button class="btn ghost" type="button" data-done>${T.status === 'done' ? 'Stamp more / album' : 'Trip done: stamp &amp; make album'}</button><button class="btn ghost danger" type="button" data-del>Delete trip</button>` : ''}</div></form>`;
  const f = $('[data-tf]', el);
  f.onsubmit = async e => { e.preventDefault(); const d = new FormData(f);
    if (!T.stops.length){ toast('Add at least one park first.'); return; }
    if (!rinfo && T.stops.length > 1) await new Promise(res => { let n = 0; const iv = setInterval(() => { if (rinfo || ++n > 30){ clearInterval(iv); res(); } }, 200); });
    const row = {title: d.get('title').trim(), start_date: d.get('start_date') || null, end_date: d.get('end_date') || null, notes: d.get('notes').trim() || null, visibility: d.get('pub') ? 'public' : 'private', park_ids: T.stops, miles: rinfo && rinfo.legs ? Math.round(rinfo.legs.reduce((s, l) => s + l.mi, 0)) : Math.round(pathLen(T.stops)), updated_at: new Date().toISOString()};
    if (row.start_date && row.end_date && row.end_date < row.start_date){ toast('The "home by" date is before the leave date.'); return; }
    const b = $('button[type=submit]', f); b.disabled = true;
    const r = T.id ? await sb.from('trips').update(row).eq('id', T.id).select('*').single() : await sb.from('trips').insert(row).select('*').single();
    b.disabled = false;
    if (r.error){ toast('Could not save: ' + r.error.message); return; }
    const isNew = !T.id; Object.assign(T, {id: r.data.id, title: r.data.title, start_date: r.data.start_date || '', end_date: r.data.end_date || '', notes: r.data.notes || '', visibility: r.data.visibility});
    if (isNew) try { localStorage.removeItem(DRAFT); } catch(e){}
    await loadTrips(); el.dataset.for = ''; head(); draw(false); drawCards(); history.replaceState(null, '', '?trip=' + T.id); toast(isNew ? 'Trip saved.' : 'Changes saved.'); };
  const del = $('[data-del]', f); if (del) del.onclick = async () => { if (!confirm(`Delete "${T.title}"? Parks stamped and albums made from it stay.`)) return;
    const r = await sb.from('trips').delete().eq('id', T.id); if (r.error){ toast(r.error.message); return; }
    await loadTrips(); history.replaceState(null, '', location.pathname); el.dataset.for = ''; newTrip(); toast('Trip deleted.'); };
  const dn = $('[data-done]', f); if (dn) dn.onclick = finish;
}

/* trip done: stamp the parks and start an album */
function finish(){
  const def = T.start_date || today;
  const m = modal(`<h2>Trip done</h2><p class="sub">Stamp the parks you made it to, and start an album for the photos.</p>
<form class="pl-form" data-fin><fieldset><legend class="mono">Stamp these parks</legend>${T.stops.map(id => { const p = PK.get(id); return `<div class="fin-r"><label class="ck"><input type="checkbox" name="s" value="${id}" checked> ${esc(p.name)}</label><input type="date" name="d-${id}" value="${def}" aria-label="Date at ${esc(p.name)}"></div>`; }).join('')}</fieldset>
<label class="ck"><input type="checkbox" name="album" ${T.album_id ? '' : 'checked'} ${T.album_id ? 'disabled' : ''}> ${T.album_id ? 'Album already made for this trip' : 'Make an album called “' + esc(T.title) + '”'}</label>
<label>Album is<select name="vis"><option value="public">Public</option><option value="unlisted">Unlisted (link only)</option><option value="private">Private</option></select></label>
<div class="pl-fa"><button class="btn sign" type="submit">Stamp &amp; finish</button></div></form>`, {label: 'Trip done'});
  const f = $('[data-fin]', m.el);
  f.onsubmit = async e => { e.preventDefault(); const d = new FormData(f); const b = $('button[type=submit]', f); b.disabled = true; b.textContent = 'Stamping…';
    try {
      const ids = d.getAll('s'); const rows = ids.map(id => ({park_id: id, visited_on: d.get('d-' + id) || def}));
      const have = new Set(visits.map(v => v.park_id + '|' + v.visited_on)); const fresh = rows.filter(r => !have.has(r.park_id + '|' + r.visited_on));
      if (fresh.length){ const r = await sb.from('park_visits').insert(fresh).select('*'); if (r.error) throw r.error; r.data.forEach(v => { visits.push(v); stamped.add(v.park_id); }); }
      let album = null;
      if (d.get('album') && !T.album_id){
        let slug = slugify(T.title); const ex = await sb.from('albums').select('id').eq('slug', slug); if (ex.data && ex.data.length) slug += '-' + Math.random().toString(36).slice(2, 6);
        const r = await sb.from('albums').insert({title: T.title, slug, visibility: d.get('vis'), start_date: T.start_date || null, end_date: T.end_date || null, story: T.notes || null, park_id: T.stops[0] || null}).select('id,slug').single();
        if (r.error) throw r.error; album = r.data;
      }
      const up = {status: 'done', updated_at: new Date().toISOString()}; if (album) up.album_id = album.id;
      const r2 = await sb.from('trips').update(up).eq('id', T.id); if (r2.error) throw r2.error;
      T.status = 'done'; if (album) T.album_id = album.id;
      await loadTrips(); $('[data-save]').dataset.for = ''; head(); draw(false); drawCards();
      f.outerHTML = `<div><p class="sub">${fresh.length} park${fresh.length === 1 ? '' : 's'} stamped.${album ? ' The album is ready for photos.' : ''}</p><div class="pl-fa">${album ? `<a class="btn sign" href="dashboard.html?tab=upload&album=${album.id}">Upload the trip photos ▸</a>` : ''}<a class="btn ghost" href="parks.html">See the roadmap</a></div></div>`;
    } catch(err){ toast('Something went wrong: ' + (err.message || err)); b.disabled = false; b.textContent = 'Stamp & finish'; }
  };
}

/* start */
const want = Q.get('trip'), add = Q.get('add');
drawCards();
if (want && trips.find(t => t.id === want)) openTrip(trips.find(t => t.id === want));
else { head(); draw(); fit(); }
if (add && byCode.has(add)){ const p = byCode.get(add); if (!T.stops.includes(p.id)){ T.stops.push(p.id); draw(); } fit(); toast(p.name + ' is in the plan.'); history.replaceState(null, '', location.pathname + (T.id ? '?trip=' + T.id : '')); setTimeout(() => $('#planner').scrollIntoView({behavior: 'auto'}), 50); }
window.DCT = {get T(){ return T; }, optimize, pathLen, admin: () => admin};
})();
