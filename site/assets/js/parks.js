(async function(){
'use strict';
const {$, $$, esc, url, data, fdate} = DC;
const [parks, visits, photos] = await Promise.all([data.parks(), data.visits(), data.photos()]);
const first = new Map(), all = new Map();
visits.forEach(v => { if (!first.has(v.park_id)) first.set(v.park_id, v); (all.get(v.park_id) || all.set(v.park_id, []).get(v.park_id)).push(v); });
const nat = parks.filter(p => p.kind === 'national'), natV = nat.filter(p => first.has(p.id));
const extra = parks.filter(p => p.kind !== 'national');
$('[data-stat=pvisited]').textContent = natV.length; $('[data-stat=ptotal]').textContent = nat.length;
const bp = $('.bigprog .pbar'); requestAnimationFrame(() => bp.style.setProperty('--pp', (natV.length / Math.max(1, nat.length) * 100).toFixed(1) + '%'));
if (extra.length){ const s = document.createElement('p'); s.className = 'mono pcount'; s.style.marginTop = '10px'; s.textContent = `Plus ${extra.filter(p => first.has(p.id)).length} of ${extra.length} state and other parks Dale added`; $('.bigprog').appendChild(s); }
const pho = new Map(); photos.forEach(p => { if (p.park_id) (pho.get(p.park_id) || pho.set(p.park_id, []).get(p.park_id)).push(p); });

/* map */
const markers = new Map(); let map;
if (window.L){
  map = DC.baseMap($('#parkmap'));
  const R = {l48: [[24.5, -125], [49.5, -66.5]], ak: [[55, -170], [70.5, -138]], hi: [[18.7, -160.6], [22.3, -154.6]], as: [[-14.6, -171], [-13.9, -169.3]], vi: [[18.2, -65.1], [18.5, -64.4]], all: [[-15, -172], [71, -64]]};
  map.fitBounds(R.l48);
  const mt = $('.map-tabs');
  mt.innerHTML = [['l48','Lower 48'],['ak','Alaska'],['hi','Hawaii'],['as','American Samoa'],['vi','Virgin Islands'],['all','Everything']].map(([k, n], i) => `<button class="chip" data-region="${k}" aria-pressed="${i === 0}">${n}</button>`).join('');
  mt.onclick = e => { const b = e.target.closest('[data-region]'); if (!b) return; $$('[data-region]', mt).forEach(c => c.setAttribute('aria-pressed', String(c === b))); map.flyToBounds(R[b.dataset.region], {duration: DC.RM ? 0 : .8}); };
  parks.forEach(p => {
    const v = first.get(p.id);
    const icon = L.divIcon({className: '', iconSize: v ? [26, 26] : [18, 18], iconAnchor: v ? [13, 13] : [9, 9], html: `<div class="ppin${v ? ' v' : ''}${p.kind !== 'national' ? ' s' : ''}">${v ? '✓' : ''}</div>`});
    const m = L.marker([p.lat, p.lng], {icon, title: p.name + (v ? ' (stamped)' : ''), keyboard: true, zIndexOffset: v ? 500 : 0}).addTo(map);
    const ph = pho.get(p.id) || [];
    m.bindPopup(() => `<div class="pop"><h4>${esc(p.name)}</h4><p>${esc(p.states || '')} · ${v ? 'Stamped ' + esc(fdate(v.visited_on)) + ((all.get(p.id) || []).length > 1 ? ` · ${all.get(p.id).length} visits` : '') + (v.is_sample ? ' · sample' : '') : 'Not stamped yet'}</p>${ph.length ? `<div class="pthumbs">${ph.slice(0, 6).map((x, k) => `<button data-k="${k}" aria-label="Open ${esc(x.title || 'photo')}"><img src="${url(x.path_thumb)}" alt=""></button>`).join('')}</div>` : ''}<a href="park.html?p=${esc(p.code)}">${ph.length ? `See all ${ph.length} photos` : 'Open the park page'} ▸</a>${DC.popLinks(p)}</div>`);
    m.on('popupopen', e => e.popup.getElement().querySelectorAll('[data-k]').forEach(b => b.onclick = () => DC.lightbox(ph, +b.dataset.k, {parks})));
    markers.set(p.id, m);
  });
  const route = parks.filter(p => first.has(p.id)).sort((a, b) => first.get(a.id).visited_on < first.get(b.id).visited_on ? -1 : 1);
  if (route.length > 1) L.polyline(route.map(p => [p.lat, p.lng]), {color: '#e8793a', weight: 3.5, dashArray: '2 9', lineCap: 'round', opacity: .95}).addTo(map);
  route.forEach((p, i) => L.marker([p.lat, p.lng], {interactive: false, icon: L.divIcon({className: '', iconSize: [20, 20], iconAnchor: [-6, 24], html: `<span style="font:600 11px DM Mono,monospace;background:#0d1714;color:#f3ead7;padding:2px 6px;border-radius:4px;white-space:nowrap">${i + 1}</span>`})}).addTo(map));
}

/* checklist */
const ol = $('[data-plist]'); let pf = 'all', pq = '';
function list(){
  const items = parks.filter(p => (pf === 'all') || (pf === 'v' && first.has(p.id)) || (pf === 'n' && !first.has(p.id)) || (pf === 'state' && p.kind !== 'national'))
    .filter(p => !pq || (p.name + ' ' + (p.states || '')).toLowerCase().includes(pq));
  ol.innerHTML = items.map(p => { const v = first.get(p.id), n = (pho.get(p.id) || []).length;
    return `<li class="${v ? 'v' : ''}"><span class="ck" aria-hidden="true">✓</span><a href="park.html?p=${esc(p.code)}"><b>${esc(p.name)}</b><span>${esc(p.states || '')}${p.kind !== 'national' ? ' · ' + esc(p.kind === 'state' ? 'State park' : 'Other') : ''}${v ? ' · ' + esc(fdate(v.visited_on)) : ''}</span></a><span class="pn">${v ? (n ? n + ' photos' : 'Stamped') : 'Still to go'}</span>${map ? `<button class="loc" data-id="${p.id}" aria-label="Show ${esc(p.name)} on the map">⌖</button>` : ''}</li>`; }).join('') || '<li>No parks match.</li>';
}
$$('[data-pf]').forEach(b => b.onclick = () => { pf = b.dataset.pf; $$('[data-pf]').forEach(c => c.setAttribute('aria-pressed', String(c === b))); list(); });
$('[data-pq]').oninput = e => { pq = e.target.value.trim().toLowerCase(); list(); };
ol.onclick = e => { const b = e.target.closest('.loc'); if (!b) return; const m = markers.get(b.dataset.id); map.flyTo(m.getLatLng(), 8, {duration: DC.RM ? 0 : .8}); setTimeout(() => m.openPopup(), DC.RM ? 0 : 850); $('#parkmap').scrollIntoView({behavior: DC.RM ? 'auto' : 'smooth', block: 'center'}); };
list();

/* stamps */
const order = [...parks.filter(p => first.has(p.id)).sort((a, b) => first.get(a.id).visited_on < first.get(b.id).visited_on ? -1 : 1), ...parks.filter(p => !first.has(p.id))];
$('[data-stamps]').innerHTML = order.map(p => { const v = first.get(p.id); return `<a class="stamp${v ? '' : ' off'}" href="park.html?p=${esc(p.code)}" style="--rot:${(DC.hash(p.code) % 17) - 8}deg">${DC.stamp(p, v && v.visited_on)}<span class="slbl">${esc(p.short_name || p.name)}</span></a>`; }).join('');
})();
