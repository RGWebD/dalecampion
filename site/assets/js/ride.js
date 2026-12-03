/* One ride: route map, elevation profile, gallery, season status, nearby rides, Dale's log. Also renders Dale's own rides (ride.html?c=<id>). */
(async function(){
'use strict';
const {$, $$, esc, toast, modal} = DC; const M = window.MOTO;
const Q = new URLSearchParams(location.search);
const [R, S] = await Promise.all([M.rides(), M.session()]);
const dataEl = $('#ride-data'); let r = dataEl ? R.find(x => x.id === JSON.parse(dataEl.textContent).id) : null;
let D = await M.myData(S);
/* Dale's own ride */
if (!r){ const root = $('[data-ride-root]'); const c = D.mine.find(x => x.id === Q.get('c'));
  if (!c){ root.innerHTML = `<div class="sec"><p class="kicker mono">Trail closed</p><h1>That ride isn't on the map.</h1><p class="lede">It may be private or deleted.</p><p><a class="btn sign" href="rides.html">Back to the road atlas ▸</a></p></div>`; return; }
  r = c; document.title = c.name + ' · Dale Campion';
  const photos = M.photoUrls(c, S.admin ? await M.myPhotos(S.sb) : await DC.data.photos().catch(() => []));
  const tw = c.twist || M.twOf(M.degPerMile(c._line));
  root.outerHTML = `<article class="rd"><section class="rd-hero"><div class="topo-bg" aria-hidden="true"></div><div class="wrap"><nav class="crumbs mono"><a href="rides.html">Road atlas</a> › <a href="rides.html#log">Rider log</a></nav>
<div class="rd-head"><div><p class="kicker mono">Dale's own ride${c.source === 'gpx' ? ' · GPX track' : ''}</p><h1>${esc(c.name)}</h1><p class="lede">${c.ridden_on ? 'Ridden ' + DC.fdate(c.ridden_on) : ''}${c.bike ? ' on the ' + esc(c.bike) : ''}</p></div><div class="rd-patch" aria-hidden="true">${M.patch(c, {earned: true, size: 150})}</div></div>
<dl class="gauges"><div><dt class="mono">Miles</dt><dd>${M.miles(c)}</dd></div><div><dt class="mono">Twistiness</dt><dd>${M.twm(tw)}<small>${M.TW[tw]}</small></dd></div>${c.rating ? `<div><dt class="mono">Rating</dt><dd>${'★'.repeat(c.rating)}<small>out of 5</small></dd></div>` : ''}</dl>
<div class="ctas"><a class="btn sign" href="${esc(M.gmapsLine(c._line, false))}" target="_blank" rel="noopener">Open in Google Maps ↗</a>${S.admin ? '<a class="btn ghost" href="rides.html#log">Edit in the rider log</a>' : ''}</div></div></section>
<section class="sec"><div class="wrap rd-grid"><div class="rd-col"><h2>Field notes</h2><p class="rd-desc">${esc(c.notes || 'No notes yet.')}</p>${photos.length ? `<div class="le-ph big">${photos.map(p => `<a href="${esc(p.l)}" target="_blank" rel="noopener"><img src="${esc(p.t)}" alt="Ride photo" loading="lazy"></a>`).join('')}</div>` : ''}</div>
<div class="rd-col"><h2>Route map</h2><div class="map rd-map" id="rdmap" role="region" aria-label="Route map"></div></div></div></section>
<section class="sec rd-pair"><div class="wrap"><div class="sec-h"><p class="kicker mono">Make a weekend of it</p><h2>Rides nearby</h2></div><ol class="rc-list" data-pair></ol></div></section></article>`;
  const map = DC.baseMap($('#rdmap')); const pl = L.polyline(c._line, M.lineStyle(c)).addTo(map); map.fitBounds(pl.getBounds().pad(.15));
  pairs(c); return; }

/* researched ride */
const s = M.season(r); $('[data-status]').innerHTML = `<span class="rs ${s.cls}">${s.open ? (s.best ? 'Prime season' : 'Open') : 'Closed for the season'}</span> ${esc(s.txt)}`;
$('[data-patch]').innerHTML = M.patch(r, {earned: false, size: 150});
const det = await fetch(`assets/data/rides/${r.id}.json`).then(x => x.json()).catch(() => null);
const line = det ? M.decode(det.line) : r._line;
const map = DC.baseMap($('#rdmap')); const pl = L.polyline(line, M.lineStyle(r)).addTo(map); map.fitBounds(pl.getBounds().pad(.12));
const pin = (p, t) => L.marker(p, {icon: L.divIcon({className: '', html: `<span class="b-pin">${t}</span>`, iconSize: [26, 26], iconAnchor: [13, 13]})}).addTo(map);
pin(line[0], 'A').bindPopup('Start: ' + esc(r.frm)); if (!r.loop) pin(line[line.length - 1], 'B').bindPopup('End: ' + esc(r.to));
/* elevation profile */
if (det && det.prof && det.prof.length > 2){ const P = det.prof, W = 640, H = 190, pad = 34; const mx = P[P.length - 1][0] || 1, lo = Math.min(...P.map(p => p[1])), hi = Math.max(...P.map(p => p[1])), rg = Math.max(hi - lo, 200);
  const X = d => pad + (W - pad - 8) * d / mx, Y = f => H - 24 - (H - 40) * (f - lo) / rg; const d = P.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
  const ticks = [lo, lo + rg / 2, lo + rg].map(f => `<text x="4" y="${Y(f) + 4}" class="ax">${Math.round(f).toLocaleString()}</text>`).join('');
  $('[data-elev]').innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="eg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e8793a" stop-opacity=".55"/><stop offset="1" stop-color="#e8793a" stop-opacity="0"/></linearGradient></defs>
<path d="${d}L${X(mx)} ${H - 24}L${X(0)} ${H - 24}Z" fill="url(#eg)"/><path d="${d}" fill="none" stroke="#f39a5d" stroke-width="2.4" vector-effect="non-scaling-stroke"/>${ticks}<text x="${X(0)}" y="${H - 6}" class="ax">0 mi</text><text x="${X(mx) - 4}" y="${H - 6}" text-anchor="end" class="ax">${Math.round(mx)} mi</text><line class="cur" x1="0" x2="0" y1="10" y2="${H - 24}" hidden/></svg><p class="mono small elev-r" aria-live="polite">Feet above sea level · move along the chart to find the spot on the map</p>`;
  const svg = $('[data-elev] svg'), cur = $('.cur', svg), out = $('.elev-r'); let dot = null;
  const mv = e => { const b = svg.getBoundingClientRect(); const x = ((e.touches ? e.touches[0].clientX : e.clientX) - b.left) / b.width * W; const dm = Math.max(0, Math.min(mx, (x - pad) / (W - pad - 8) * mx)); const k = P.reduce((bi, p, i) => Math.abs(p[0] - dm) < Math.abs(P[bi][0] - dm) ? i : bi, 0);
    cur.setAttribute('x1', X(P[k][0])); cur.setAttribute('x2', X(P[k][0])); cur.hidden = false; out.textContent = `Mile ${P[k][0]} · ${P[k][1].toLocaleString()} ft`;
    const tot = M.len(line); let acc = 0, at = line[0]; for (let i = 1; i < line.length; i++){ acc += M.hav(line[i - 1], line[i]); if (acc >= P[k][0] / mx * tot){ at = line[i]; break; } }
    if (!dot) dot = L.circleMarker(at, {radius: 7, color: '#f3ead7', weight: 2, fillColor: '#e8793a', fillOpacity: 1}).addTo(map); else dot.setLatLng(at); };
  svg.addEventListener('mousemove', mv); svg.addEventListener('touchmove', mv, {passive: true}); }
/* gallery */
$$('[data-ph]').forEach(b => b.onclick = () => { let i = +b.dataset.ph; const show = () => { const p = r.ph[i]; m.el.querySelector('.ph-in').innerHTML = `<img src="${esc(p.l)}" alt="${esc(p.cap)}"><p class="mono small">${esc(p.cap)} · <a href="${esc(p.pg)}">${esc(p.by)}</a> · ${esc(p.lic)}</p>`; };
  const m = modal(`<div class="phbox"><div class="ph-in"></div>${r.ph.length > 1 ? '<div class="b-acts"><button class="btn ghost sm" data-p="-1">◂ Previous</button><button class="btn ghost sm" data-p="1">Next ▸</button></div>' : ''}</div>`, {label: 'Photo'});
  show(); $$('[data-p]', m.el).forEach(x => x.onclick = () => { i = (i + +x.dataset.p + r.ph.length) % r.ph.length; show(); }); });
$('[data-share]').onclick = () => DC.share({title: r.name, text: `${r.name}: ${M.miles(r)} miles of ${M.TW[r.tw].toLowerCase()}`, link: location.href.split('#')[0]});
/* Dale's log */
function drawMine(){ const mine = D.log.filter(l => l.ride_id === r.id); const rid = mine.some(l => l.status === 'ridden');
  $('[data-patch]').innerHTML = M.patch(r, {earned: rid, size: 150});
  $('[data-rlog]').hidden = !mine.length; $('[data-rlog-list]').innerHTML = `<ol class="lg-list">${mine.map(l => `<li class="le"><div class="le-b"><h3>${l.status === 'ridden' ? '✓ Ridden' + (l.ridden_on ? ' ' + DC.fdate(l.ridden_on) : '') : '☆ On the wishlist'}</h3><p class="mono">${l.bike ? esc(l.bike) : ''}${l.rating ? ' · ' + '★'.repeat(l.rating) : ''}${S.admin ? ' · ' + (l.visibility === 'public' ? 'Public' : 'Private') : ''}</p>${l.notes ? `<p class="le-n">${esc(l.notes)}</p>` : ''}${S.admin ? `<button class="btn ghost sm" data-edit="${l.id}">Edit</button>` : ''}</div></li>`).join('')}</ol>`;
  if (S.admin){ const lb = $('[data-log-btn]'), wb = $('[data-wish-btn]'); lb.hidden = false; wb.hidden = mine.some(l => l.status === 'wishlist') || rid; } }
drawMine();
const saved = async () => { D = await M.myData(S); drawMine(); };
if (S.admin){ M.bikes(S, D.log, D.mine); $('[data-log-btn]').onclick = () => M.logModal(S, r, null, {status: 'ridden', onSaved: saved}); $('[data-wish-btn]').onclick = () => M.logModal(S, r, null, {status: 'wishlist', onSaved: saved});
  $('[data-rlog-list]').addEventListener('click', e => { const b = e.target.closest('[data-edit]'); if (b) M.logModal(S, r, D.log.find(l => l.id === b.dataset.edit), {onSaved: saved}); }); }
pairs(r);
function pairs(x){ const end = x._line[x._line.length - 1], st = x._line[0];
  const near = R.concat(D.mine).filter(o => o.id !== x.id).map(o => ({o, d: Math.min(M.nearest(st, o._line).d, M.nearest(end, o._line).d)})).sort((a, b) => a.d - b.d).slice(0, 4);
  $('[data-pair]').innerHTML = near.map(({o, d}) => `<li class="rc"><a href="${o.custom ? 'ride.html?c=' + o.id : 'ride-' + o.id + '.html'}">${o.ph && o.ph[0] ? `<img src="${esc(o.ph[0].t)}" alt="${esc(o.ph[0].cap)}" loading="lazy" width="330" height="220">` : `<span class="noimg">${M.sketch(o._line, {w: 330, h: 220, stroke: '#e8793a', sw: 4, pad: 28})}</span>`}<span class="rc-b"><b>${esc(o.name)}</b><span class="mono">${d < 1 ? 'Connects to this ride' : Math.round(d) + ' mi away'}</span><span class="rc-s"><span>${M.miles(o)} mi</span>${o.tw ? M.twm(o.tw) : ''}</span></span></a></li>`).join(''); }
})();
