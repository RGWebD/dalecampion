/* Road atlas shared helpers: ride data, geometry, season, patches, Dale's log (owner-only writes via RLS). */
(function(){
'use strict';
const {$, esc, C} = DC;
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const TW = ['', 'Easy sweepers', 'Gentle curves', 'Curvy', 'Very twisty', 'Switchback heaven'];
const TWC = ['', '#9cc3cf', '#8ea889', '#d9a443', '#e8793a', '#ff4f3a'];
const REG = {pnw: 'Pacific Northwest', california: 'California', rockies: 'Rockies & Black Hills', southwest: 'Desert Southwest', appalachians: 'Appalachians', northeast: 'New England & Northeast', heartland: 'Heartland & Deep South', florida: 'Florida (home roads)', alaska: 'Alaska'};
const HOME = {lat: 29.8269, lng: -82.5968, name: 'High Springs, FL'};
const SCEN = {mountain: ['mountain','alpine','hills','overlooks'], alpine: ['alpine','tundra','glaciers'], coast: ['coast','beaches','islands','cliffs','dunes'], forest: ['forest','redwoods','sequoias','rainforest'], canyon: ['canyon','gorge','redrock','cliffs'], desert: ['desert','dunes','redrock','ranchland'], water: ['river','lakes','waterfalls','springs','marsh'], volcano: ['volcano','lava']};
const SCENL = {mountain: 'mountains', alpine: 'alpine passes', coast: 'coastline', forest: 'forest', canyon: 'canyons', desert: 'desert', water: 'rivers and lakes', volcano: 'volcanoes'};
const R = 3958.8, rad = x => x * Math.PI / 180;
function hav(a, b){ const dl = rad(b[0] - a[0]), dg = rad(b[1] - a[1]); const h = Math.sin(dl / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); }
function len(pts){ let s = 0; for (let i = 1; i < pts.length; i++) s += hav(pts[i - 1], pts[i]); return s; }
function decode(str){ let i = 0, la = 0, lo = 0; const out = [];
  while (i < str.length){ for (const k of [0, 1]){ let b, sh = 0, r = 0; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); const d = r & 1 ? ~(r >> 1) : r >> 1; if (k) lo += d; else la += d; } out.push([la / 1e5, lo / 1e5]); }
  return out; }
function encode(pts){ let pl = 0, pg = 0, s = ''; const enc1 = v => { v = v < 0 ? ~(v << 1) : v << 1; let o = ''; while (v >= 32){ o += String.fromCharCode((32 | (v & 31)) + 63); v >>= 5; } return o + String.fromCharCode(v + 63); };
  for (const [la, lo] of pts){ const a = Math.round(la * 1e5), b = Math.round(lo * 1e5); s += enc1(a - pl) + enc1(b - pg); pl = a; pg = b; } return s; }
function simplify(pts, tol){ if (pts.length < 3) return pts; const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length){ const [s, e] = st.pop(); const a = pts[s], b = pts[e]; let md = 0, mi = -1; const dx = b[1] - a[1], dy = b[0] - a[0], dd = dx * dx + dy * dy;
    for (let i = s + 1; i < e; i++){ const p = pts[i]; let t = dd ? ((p[1] - a[1]) * dx + (p[0] - a[0]) * dy) / dd : 0; t = Math.max(0, Math.min(1, t)); const d = Math.hypot(p[1] - a[1] - t * dx, p[0] - a[0] - t * dy); if (d > md){ md = d; mi = i; } }
    if (mi > 0 && md > tol){ keep[mi] = 1; st.push([s, mi], [mi, e]); } }
  return pts.filter((_, i) => keep[i]); }
function bearing(a, b){ const la1 = rad(a[0]), la2 = rad(b[0]), dl = rad(b[1] - a[1]); return Math.atan2(Math.sin(dl) * Math.cos(la2), Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dl)) * 180 / Math.PI; }
function resample(pts, step){ const out = [pts[0]]; let acc = 0; for (let i = 1; i < pts.length; i++){ let a = pts[i - 1]; const b = pts[i]; let d = hav(a, b); while (acc + d >= step && d > 0){ const t = (step - acc) / d; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; out.push(a); d = hav(a, b); acc = 0; } acc += d; } out.push(pts[pts.length - 1]); return out; }
function degPerMile(pts){ if (pts.length < 3) return 0; const rs = resample(pts, 0.031); let t = 0; for (let i = 1; i < rs.length - 1; i++){ const d = ((bearing(rs[i], rs[i + 1]) - bearing(rs[i - 1], rs[i]) + 540) % 360) - 180; if (Math.abs(d) > 4 && Math.abs(d) < 150) t += Math.abs(d); } const m = len(rs); return m ? t / m : 0; }
const twOf = d => d >= 550 ? 5 : d >= 370 ? 4 : d >= 230 ? 3 : d >= 110 ? 2 : 1;
function nearest(pt, line){ let best = Infinity, at = line[0]; const step = Math.max(1, Math.floor(line.length / 400)); for (let i = 0; i < line.length; i += step){ const d = hav(pt, line[i]); if (d < best){ best = d; at = line[i]; } } return {d: best, at}; }
function monthsTxt(m){ if (!m || m.length === 12) return 'All year'; m = m.slice().sort((a, b) => a - b); const runs = []; let s = m[0], p = m[0]; for (const x of m.slice(1)){ if (x === p + 1){ p = x; continue; } runs.push([s, p]); s = p = x; } runs.push([s, p]); return runs.map(([a, b]) => a === b ? MON[a - 1] : MON[a - 1] + '–' + MON[b - 1]).join(', '); }
function season(r, month){ month = month || (new Date().getMonth() + 1); const open = !r.months || r.months.includes(month), best = r.best && r.best.includes(month);
  if (!open){ const nxt = [...Array(12)].map((_, k) => ((month + k) % 12) + 1).find(x => r.months.includes(x)); return {open, best, cls: 'closed', txt: `Usually closed in ${MONL[month - 1]}. Opens around ${MONL[nxt - 1]}.`}; }
  return {open, best, cls: best ? 'best' : 'open', txt: best ? `${MONL[month - 1]} is prime riding season here.` : `Usually open in ${MONL[month - 1]}.`}; }
function hrs(h){ h = Math.max(h || 0, .25); let H = Math.floor(h), M = Math.round((h - H) * 4) * 15; if (M === 60){ H++; M = 0; } return (H ? H + ' hr ' : '') + (M ? M + ' min' : '').trim() || '15 min'; }
const miles = r => (r.est ? '≈' : '') + (Math.round(r.mi * 10) / 10).toLocaleString();
function twm(n){ return `<span class="twm" role="img" aria-label="Twistiness ${n} of 5: ${TW[n]}">${[0,1,2,3,4].map(k => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</span>`; }
/* tiny route sketch, like an atlas inset */
function sketch(line, {w = 120, h = 80, stroke = 'currentColor', sw = 3, pad = 8} = {}){
  if (!line || line.length < 2) return '';
  const la = line.map(p => p[0]), lo = line.map(p => p[1]); const mla = (Math.min(...la) + Math.max(...la)) / 2, k = Math.cos(rad(mla));
  const x0 = Math.min(...lo) * k, x1 = Math.max(...lo) * k, y0 = Math.min(...la), y1 = Math.max(...la); const s = Math.min((w - 2 * pad) / ((x1 - x0) || 1e-6), (h - 2 * pad) / ((y1 - y0) || 1e-6));
  const ox = (w - (x1 - x0) * s) / 2, oy = (h - (y1 - y0) * s) / 2; const pts = simplify(line, Math.max((x1 - x0), (y1 - y0)) / 160);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + (ox + (p[1] * k - x0) * s).toFixed(1) + ' ' + (h - oy - (p[0] - y0) * s).toFixed(1)).join('');
  const st = pts[0], en = pts[pts.length - 1]; const P = p => [(ox + (p[1] * k - x0) * s).toFixed(1), (h - oy - (p[0] - y0) * s).toFixed(1)];
  return `<svg viewBox="0 0 ${w} ${h}" class="sketch" aria-hidden="true"><path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${P(st)[0]}" cy="${P(st)[1]}" r="${sw + 1}" fill="${stroke}"/><circle cx="${P(en)[0]}" cy="${P(en)[1]}" r="${sw + 1}" fill="none" stroke="${stroke}" stroke-width="2"/></svg>`; }
/* embroidered patch: shape by region, route stitched in the middle */
const SHAPES = {pnw: 'M60 4 L112 34 L112 86 L60 116 L8 86 L8 34Z', rockies: 'M60 4 L116 60 L60 116 L4 60Z', southwest: 'M10 10 H110 V80 Q60 122 10 80Z', appalachians: 'M60 4 A56 56 0 1 1 59.9 4Z', california: 'M14 8 H106 Q116 60 60 116 Q4 60 14 8Z', northeast: 'M60 4 L76 40 L116 44 L86 72 L94 112 L60 92 L26 112 L34 72 L4 44 L44 40Z', heartland: 'M8 24 Q60 -6 112 24 V96 Q60 126 8 96Z', florida: 'M60 4 A56 56 0 1 1 59.9 4Z', alaska: 'M60 2 L114 36 L98 112 H22 L6 36Z', custom: 'M12 12 H108 V108 H12Z'};
const PCOL = {pnw: ['#2f5a46', '#9cc3cf'], rockies: ['#3b4f6b', '#f3ead7'], southwest: ['#8a3f22', '#f3c27a'], appalachians: ['#4a3a5e', '#d9a443'], california: ['#a0572b', '#f6dfb4'], northeast: ['#7a2b2b', '#f3ead7'], heartland: ['#55602e', '#f0d68a'], florida: ['#1f6b70', '#ffd38a'], alaska: ['#25465e', '#cfe6ee'], custom: ['#6b4428', '#e8793a']};
function patch(r, {earned = false, size = 120, label} = {}){
  const reg = r.region || 'custom', sh = SHAPES[reg] || SHAPES.custom, [bg, fg] = PCOL[reg] || PCOL.custom; const line = r._line || (r.line ? decode(r.line) : null);
  const inner = line ? sketch(line, {w: 64, h: 46, stroke: fg, sw: 2.6, pad: 2}).replace('<svg ', '<svg x="28" y="30" width="64" height="46" ') : '';
  const nm = esc((label || r.name || '').replace(/^(The )/, '')).slice(0, 26), id = 'p' + DC.hash(r.id || r.name);
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" class="patch${earned ? ' earned' : ''}" aria-hidden="true"><defs><path id="${id}" d="M22 92 Q60 112 98 92"/></defs>
<path d="${sh}" fill="${earned ? bg : '#1c2a24'}" stroke="${earned ? fg : '#3a4a42'}" stroke-width="5"/><path d="${sh}" fill="none" stroke="${earned ? 'rgba(0,0,0,.35)' : 'rgba(243,234,215,.12)'}" stroke-width="1.6" stroke-dasharray="3 3" transform="translate(60 60) scale(.86) translate(-60 -60)"/>
<g opacity="${earned ? 1 : .45}">${inner}<text x="60" y="24" text-anchor="middle" font-family="DM Mono,monospace" font-size="8" letter-spacing="1.5" fill="${earned ? fg : '#8a978f'}">${earned ? 'RIDDEN' : 'NOT YET'}</text><text font-family="Fraunces,Georgia,serif" font-weight="700" font-size="${nm.length > 18 ? 8 : 9.5}" fill="${earned ? fg : '#8a978f'}"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${nm}</textPath></text></g></svg>`; }
/* data */
let ridesP = null;
function rides(){ return ridesP || (ridesP = fetch('assets/data/rides.json?v=' + (document.querySelector('script[src*="moto.js"]')?.src.split('v=')[1] || '')).then(r => r.json()).then(d => { d.rides.forEach(r => { r._line = decode(r.line); }); return d.rides; })); }
async function session(){ let sb = null, admin = false;
  if (window.supabase){ sb = supabase.createClient(C.url, C.anon, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: false}}); try { const {data: {session}} = await sb.auth.getSession(); if (session){ const r = await sb.rpc('is_admin'); admin = r.data === true; } } catch(e){} }
  return {sb, admin}; }
async function myData(S){ // public rows for visitors; every row for Dale
  const q = (t, o) => S.admin ? S.sb.from(t).select('*').order(o, {ascending: false}).then(r => r.data || []) : DC.rest(`${t}?select=*&order=${o}.desc`).catch(() => []);
  const [log, mine] = await Promise.all([q('ride_log', 'created_at'), q('custom_rides', 'created_at')]);
  mine.forEach(c => { c._line = decode(c.line || ''); c.region = 'custom'; c.custom = true; c.mi = +c.miles || len(c._line); c.months = null; });
  return {log, mine}; }
function totals(R, log, mine){ const byId = new Map(R.map(r => [r.id, r])); let mi = 0; const ridden = new Set(), wish = new Set();
  log.forEach(l => { const r = byId.get(l.ride_id); if (!r) return; if (l.status === 'ridden'){ ridden.add(l.ride_id); mi += r.mi; } else wish.add(l.ride_id); });
  mine.forEach(c => { mi += +c.miles || 0; });
  wish.forEach(w => { if (ridden.has(w)) wish.delete(w); });
  return {mi: Math.round(mi), ridden, wish, patches: ridden.size + mine.length}; }
/* photos: pick from Dale's albums or upload new ones (resized in the browser) */
const MEDIA = C.url + '/storage/v1/object/public/media/';
function resize(file, max, q = .84){ return new Promise((res, rej) => { const img = new Image(); img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b ? res(b) : rej(new Error('resize failed')), 'image/jpeg', q); URL.revokeObjectURL(img.src); }; img.onerror = () => rej(new Error('Could not read that image. Try a JPG or PNG.')); img.src = URL.createObjectURL(file); }); }
async function upload(sb, file){ const id = crypto.randomUUID(); const [big, th] = await Promise.all([resize(file, 1800), resize(file, 480, .8)]);
  const p = `rides/${id}.jpg`, t = `rides/${id}_t.jpg`;
  for (const [path, blob] of [[p, big], [t, th]]){ const {error} = await sb.storage.from('media').upload(path, blob, {contentType: 'image/jpeg', upsert: false}); if (error) throw error; }
  return {p, t}; }
function photoUrls(row, photos){ const out = []; const pm = new Map((photos || []).map(p => [p.id, p]));
  (row.photo_ids || []).forEach(id => { const p = pm.get(id); if (p) out.push({t: DC.url(p.path_thumb), l: DC.url(p.path_display), cap: p.title || p.caption || ''}); });
  (row.uploads || []).forEach(u => out.push({t: MEDIA + u.t, l: MEDIA + u.p, cap: ''})); return out; }
function gpx(text){ const doc = new DOMParser().parseFromString(text, 'application/xml'); if (doc.querySelector('parsererror')) throw new Error('That file is not valid GPX.');
  let pts = [...doc.getElementsByTagName('trkpt')]; if (!pts.length) pts = [...doc.getElementsByTagName('rtept')]; if (!pts.length) pts = [...doc.getElementsByTagName('wpt')];
  const line = pts.map(p => [+p.getAttribute('lat'), +p.getAttribute('lon')]).filter(p => isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0]) <= 90);
  if (line.length < 2) throw new Error('No track points found in that GPX file.');
  const nm = doc.querySelector('trk > name, rte > name, metadata > name'); const tm = doc.querySelector('trkpt time, metadata time');
  return {line, name: nm ? nm.textContent.trim() : '', date: tm ? tm.textContent.slice(0, 10) : ''}; }
async function osrm(pts){ const c = pts.map(p => p[1].toFixed(5) + ',' + p[0].toFixed(5)).join(';'); const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
  try { const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${c}?overview=full&geometries=geojson`, {signal: ctl.signal}); const d = await r.json(); if (d.code !== 'Ok') throw new Error(d.code); return {line: d.routes[0].geometry.coordinates.map(c => [c[1], c[0]]), mi: d.routes[0].distance / 1609.34, hrs: d.routes[0].duration / 3600}; } finally { clearTimeout(t); } }
let geoT = 0;
async function geocode(q){ const wait = Math.max(0, geoT + 1100 - Date.now()); if (wait) await new Promise(r => setTimeout(r, wait)); geoT = Date.now();
  const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us,ca&q=' + encodeURIComponent(q), {headers: {'Accept-Language': 'en'}}); if (!r.ok) throw new Error('Place search is busy. Try again in a moment.'); const d = await r.json(); if (!d.length) return null;
  return {lat: +d[0].lat, lng: +d[0].lon, name: d[0].display_name.split(',').slice(0, 3).join(',')}; }
function gmapsFrom(origin, r){ const s = r._line[0]; return `https://www.google.com/maps/dir/?api=1&origin=${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}&destination=${s[0].toFixed(5)},${s[1].toFixed(5)}&travelmode=driving`; }
function gmapsLine(line, loop){ const N = Math.min(8, Math.max(1, Math.floor(line.length / 3))); const f = p => p[0].toFixed(5) + ',' + p[1].toFixed(5); const w = []; for (let k = 1; k <= N; k++) w.push(line[Math.floor(line.length * k / (N + 1))]);
  return `https://www.google.com/maps/dir/?api=1&origin=${f(line[0])}&destination=${f(loop ? line[0] : line[line.length - 1])}&waypoints=${w.map(f).join('%7C')}&travelmode=driving`; }
function lineStyle(r){ return r.custom ? {color: '#e8793a', weight: 4, dashArray: '8 7', opacity: .95} : {color: TWC[r.tw] || '#d9a443', weight: 4, opacity: .9}; }
window.MOTO = {MON, MONL, TW, TWC, REG, HOME, SCEN, SCENL, hav, len, decode, encode, simplify, degPerMile, twOf, nearest, monthsTxt, season, hrs, miles, twm, sketch, patch, rides, session, myData, totals, upload, photoUrls, gpx, osrm, geocode, gmapsFrom, gmapsLine, lineStyle, MEDIA};
})();
