/* Travel Buddy: things to do near home or on the road, adventure plans, surprise day trips and the couple's shared lists.
   Data: curated High Springs field notes (assets/data/buddy-home.json), OpenStreetMap via Overpass, Wikipedia geosearch,
   Nominatim (search), OSRM (drive times), Open-Meteo (weather). Saving needs an admin login (row-level security). */
(async function(){
'use strict';
const {$, $$, esc, C, RM, toast, modal, fdate} = DC;
const Q = new URLSearchParams(location.search);
const UA_NOTE = 'dalecampion.com Travel Buddy';
const mi = m => m / 1609.344;
const R = 3958.8, rad = x => x * Math.PI / 180;
const hav = (a, b) => { const dLa = rad(b.lat - a.lat), dLo = rad(b.lng - a.lng); const h = Math.sin(dLa/2)**2 + Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLo/2)**2; return 2*R*Math.asin(Math.sqrt(h)); };
const fhr = s => { if (s == null) return ''; const m = Math.round(s / 60); if (m < 60) return `${Math.max(1, m)} min`; const h = Math.floor(m / 60), r = m % 60; return r ? `${h} hr ${r} min` : `${h} hr`; };
const estSec = miles => miles * 1.3 / 45 * 3600; // rough road estimate when OSRM is unavailable
const store = {get(k, d){ try { const v = localStorage.getItem('tb-' + k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } }, set(k, v){ try { localStorage.setItem('tb-' + k, JSON.stringify(v)); } catch(e){} }};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- categories (moods) ---------- */
const CATS = [
  ['food','Restaurants & food','#e8793a'], ['outdoor','Outdoor adventures','#8ea889'], ['trails','Trails & hikes','#6f9a5e'], ['water','Springs, water & paddling','#9cc3cf'],
  ['drives','Scenic drives','#d9a443'], ['history','History & museums','#b9a6e0'], ['shopping','Shopping & antiques','#e6c27a'], ['music','Live music & nightlife','#c0573a'],
  ['wildlife','Wildlife','#a7c47a'], ['rainy','Rainy-day','#7fa7c9'], ['moto','Motorcycle-friendly stops','#d98a5a']];
const CAT = Object.fromEntries(CATS.map(([k, n, c]) => [k, {n, c}]));
const ICON = {
  food: '<path d="M7 2v9M4 2v5a3 3 0 0 0 6 0V2M7 11v11M17 2c-2 0-3 3-3 7h3v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  outdoor: '<path d="M2 20l7-12 4 6 3-4 6 10z" fill="currentColor"/>',
  trails: '<path d="M7 22c0-6 10-6 10-12 0-3-2-5-5-6M9 4h.01M14 14h.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="1 4"/><circle cx="12" cy="4" r="2" fill="currentColor"/>',
  water: '<path d="M2 9c3-3 5 3 8 0s5 3 8 0 3 0 4 0M2 15c3-3 5 3 8 0s5 3 8 0 3 0 4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  drives: '<path d="M8 22l3-20M16 22l-3-20M12 6v2M12 12v2M12 18v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  history: '<path d="M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M2 10l10-7 10 7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  shopping: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  music: '<path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6.5" cy="18" r="2.6" fill="currentColor"/><circle cx="17.5" cy="16" r="2.6" fill="currentColor"/>',
  wildlife: '<path d="M4 15c2-4 6-6 10-5l4-3 1 3 3 1-3 2c0 4-4 7-9 7-3 0-5-2-6-5z" fill="currentColor"/>',
  rainy: '<path d="M4 13a8 8 0 0 1 16 0zM12 13v7a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  moto: '<circle cx="5.5" cy="16" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18.5" cy="16" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 16l4-6h5l4 6M13 6h3l1 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ICON.outdoor}</svg>`;

/* ---------- state ---------- */
const HOME = {name: 'High Springs, FL', short: 'High Springs', lat: 29.8269, lng: -82.5968, home: true};
let area = Object.assign({}, HOME);
let homeData = {places: []};
try { homeData = await fetch('assets/data/buddy-home.json?v=' + Date.now().toString(36).slice(0, -3)).then(r => r.json()); } catch(e){}
const CURATED = homeData.places.map(p => Object.assign({key: 'hs:' + p.id, src: 'curated'}, p));
let pool = [];            // places for the current area
let moods = new Set(store.get('moods', []));
let exRadius = 30, shown = 18;

/* ---------- Supabase (admins only) ---------- */
let sb = null, admin = false, me = '';
if (window.supabase){
  sb = supabase.createClient(C.url, C.anon, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: false}});
  try { const {data: {session}} = await sb.auth.getSession(); if (session){ me = (session.user.email || '').toLowerCase(); const r = await sb.rpc('is_admin'); admin = r.data === true; } } catch(e){}
}
const WHO = {'dalecampion@yahoo.com': 'Dale', 'rgwebd@gmail.com': 'Reese'};
const who = e => WHO[e] || (e ? e.split('@')[0] : '');

/* ---------- network helpers ---------- */
async function getJSON(url, opts = {}, ms = 20000){
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, Object.assign({signal: ac.signal}, opts)); if (!r.ok) throw new Error(r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
async function overpass(q){
  const ck = 'ov:' + DC.hash(q); const hit = sessionStorage.getItem(ck); if (hit) try { return JSON.parse(hit); } catch(e){}
  // the public Overpass servers are busy at times: ask them all at once and take the first good answer
  const d = await Promise.any(OVERPASS.map(ep => getJSON(ep, {method: 'POST', body: 'data=' + encodeURIComponent(q), headers: {'Content-Type': 'application/x-www-form-urlencoded'}}, 22000).then(j => { if (!j || !Array.isArray(j.elements)) throw new Error('bad'); return j; })));
  try { sessionStorage.setItem(ck, JSON.stringify(d)); } catch(e){} return d;
}
/* Wikivoyage: traveler-written See / Do / Eat / Drink / Buy listings from the destination's guide */
const WV = 'https://en.wikivoyage.org/w/api.php?format=json&formatversion=2&origin=*&';
async function wvArticle(a){
  const names = [...new Set([a.short, a.short && a.state ? `${a.short} (${a.state})` : '', a.name && a.name.split(',')[0]].filter(Boolean))];
  try {
    const r = await getJSON(WV + 'action=query&redirects=1&prop=coordinates|info&titles=' + encodeURIComponent(names.join('|')), {}, 12000);
    const ok = (r.query.pages || []).filter(p => !p.missing && p.coordinates && hav(a, {lat: p.coordinates[0].lat, lng: p.coordinates[0].lon}) < 40);
    if (ok.length) return ok[0];
  } catch(e){}
  try {
    const g = await getJSON(WV + `action=query&generator=geosearch&ggscoord=${a.lat}|${a.lng}&ggsradius=10000&ggslimit=5&prop=coordinates|info`, {}, 12000);
    const pg = ((g.query && g.query.pages) || []).filter(p => p.coordinates).sort((x, y) => x.index - y.index);
    if (pg.length) return pg[0];
  } catch(e){}
  return null;
}
function wvClean(v){ return v.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[(https?:[^\s\]]+)\s*([^\]]*)\]/g, '$2').replace(/'{2,}/g, '').replace(/<[^>]+>/g, '').replace(/\{\{[^}]*\}\}/g, '').trim(); }
function wvField(body, k){ const m = body.match(new RegExp('\\|\\s*' + k + '\\s*=\\s*([^|]*)')); return m ? wvClean(m[1]) : ''; }
function wvClassify(type, text){
  const t = text.toLowerCase(), c = new Set(), r = new Set();
  if (type === 'eat'){ c.add('food'); r.add('lunch'); r.add('dinner'); if (/breakfast|brunch|diner|biscuit|pancake/.test(t)) r.add('breakfast'); if (/coffee|café|cafe|bakery|pastr/.test(t)){ r.add('coffee'); c.add('rainy'); } if (/ice cream|gelato|dessert|chocolate|sweets|pie/.test(t)) r.add('dessert'); if (/fine dining|upscale|romantic|elegant|wine list|chef|tasting menu|\$\$\$|bistro|french|italian|steak/.test(t)) r.add('datenight'); if (/bbq|barbecue|burger|diner|southern/.test(t)) c.add('moto'); }
  if (type === 'drink'){ c.add('music'); c.add('food'); if (/winery|vineyard|wine/.test(t)) r.add('winery'); else r.add('brewery'); if (/live music|band|jazz|bluegrass|concert/.test(t)) r.add('music'); if (/coffee|café|cafe/.test(t)){ r.add('coffee'); c.add('rainy'); } }
  if (type === 'buy'){ c.add('shopping'); c.add('rainy'); r.add(/market/.test(t) ? 'market' : 'shop'); }
  if (type === 'see' || type === 'do' || type === 'listing'){
    if (/museum|gallery|historic|history|house|mansion|fort|church|monument|memorial|architecture|depot|lighthouse/.test(t)){ c.add('history'); r.add(/museum|gallery/.test(t) ? 'museum' : 'walk'); if (/museum|gallery|indoor/.test(t)) c.add('rainy'); }
    if (/garden|arboretum|botanical/.test(t)){ c.add('outdoor'); r.add('garden'); r.add('walk'); }
    if (/trail|hike|hiking|greenway/.test(t)){ c.add('trails'); r.add('walk'); }
    if (/waterfall|falls/.test(t)){ c.add('outdoor'); c.add('water'); r.add('waterfall'); }
    if (/spring|river|lake|kayak|canoe|paddl|tubing|swim|beach|boat|raft/.test(t)){ c.add('water'); r.add(/kayak|canoe|paddl|tubing|raft|boat/.test(t) ? 'paddle' : 'spring'); }
    if (/park|forest|preserve|outdoor|nature|mountain/.test(t)){ c.add('outdoor'); r.add('walk'); r.add('adventure'); }
    if (/overlook|view|sunset|scenic|parkway|byway/.test(t)){ c.add('drives'); c.add('moto'); r.add('sunset'); }
    if (/wildlife|bird|zoo|aquarium|nature center|animal|manatee|alligator/.test(t)){ c.add('wildlife'); r.add('wildlife'); }
    if (/theat|concert|symphony|opera|live music/.test(t)){ c.add('music'); r.add('music'); c.add('rainy'); }
    if (/market/.test(t)){ c.add('shopping'); r.add('market'); }
    if (/zipline|zip line|rafting|climb/.test(t)){ c.add('outdoor'); r.add('adventure'); }
    if (!c.size){ c.add(type === 'do' ? 'outdoor' : 'history'); r.add('see'); }
  }
  return {cats: [...c], roles: [...r]};
}
async function wikivoyage(a){
  const art = await wvArticle(a); if (!art) return [];
  const center = {lat: art.coordinates[0].lat, lng: art.coordinates[0].lon};
  const titles = [art.title];
  try { const sub = await getJSON(WV + 'action=query&list=allpages&aplimit=6&apprefix=' + encodeURIComponent(art.title + '/'), {}, 10000); (sub.query.allpages || []).forEach(p => titles.push(p.title)); } catch(e){}
  const texts = await Promise.all(titles.slice(0, 5).map(t => getJSON(WV + 'action=parse&prop=wikitext&redirects=1&page=' + encodeURIComponent(t), {}, 15000).then(r => r.parse ? r.parse.wikitext : '').catch(() => '')));
  const url = 'https://en.wikivoyage.org/wiki/' + encodeURIComponent(art.title.replace(/ /g, '_'));
  const town = art.title.split('/')[0].replace(/ \(.*\)$/, '');
  const out = [];
  texts.join('\n').replace(/\{\{\s*(see|do|eat|drink|buy|listing)\s*\|([\s\S]*?)\}\}/gi, (m, type, body) => {
    type = type.toLowerCase(); body = '|' + body; const name = wvField(body, 'name');
    if (/fest\b|festival|annual|held (each|every|in)|every (year|spring|summer|fall|autumn|winter)|(early|mid|late)[- ](january|february|march|april|may|june|july|august|september|october|november|december)|\b(in|each|every) (january|february|march|april|may|june|july|august|september|october|november|december)\b/i.test(name + ' ' + wvField(body, 'content'))) return m; // dated events, not everyday stops if (!name || name.length > 90) return m;
    const lat = parseFloat(wvField(body, 'lat')), lng = parseFloat(wvField(body, 'long'));
    const content = wvField(body, 'content').slice(0, 300), addr = wvField(body, 'address'), web = wvField(body, 'url'), hours = wvField(body, 'hours'), price = wvField(body, 'price'), phone = wvField(body, 'phone');
    let {cats, roles} = wvClassify(type, name + ' ' + content + ' ' + price); let pen = 0;
    if (/city hall|courthouse|building|church|temple|cathedral|chapel|synagogue|office|tower|bank|stadium|ballpark|baseball|arena|\bcamp\b|conference|retreat|cemetery/i.test(name) && !/museum|garden|gallery/i.test(name + ' ' + content)){ roles = ['see']; pen = 2.2; }
    const has = isFinite(lat) && isFinite(lng) && Math.abs(lat) > .1;
    out.push({key: 'wv:' + DC.hash(art.title + name), src: 'wv', name, cats, roles, lat: has ? lat : center.lat, lng: has ? lng : center.lng, approx: !has,
      addr: addr ? addr + (addr.includes(town) ? '' : ', ' + town) : (has ? '' : town), web: /^https?:/.test(web) ? web : '', hours: hours.slice(0, 120), fee: price.slice(0, 120), phone: phone.slice(0, 40),
      blurb: content, wiki: url, q: 3.4 + (content.length > 60 ? .6 : 0) + (has ? .4 : 0) - pen});
    return m;
  });
  return out;
}
let lastNom = 0;
async function nominatim(path){ const w = 1100 - (Date.now() - lastNom); if (w > 0) await sleep(w); lastNom = Date.now();
  return getJSON('https://nominatim.openstreetmap.org/' + path + (path.includes('?') ? '&' : '?') + 'format=jsonv2&accept-language=en', {}, 15000); }

/* ---------- classify OSM + Wikipedia into field-guide entries ---------- */
const CODEY = /^(?:[A-Z]{3}\d|Unnamed|SUW|COL|ALA)/i;
const FANCY = /steak|italian|french|seafood|wine|tapas|mediterranean|fine|sushi|oyster|bistro|fondue/i;
const COMFY = /diner|burger|barbecue|bbq|breakfast|american|regional|southern|chicken/i;
function classifyOSM(t){
  const c = new Set(), roles = new Set(); const am = t.amenity, sh = t.shop, to = t.tourism, le = t.leisure, cu = (t.cuisine || '') + ' ' + (t.name || '');
  if (am === 'restaurant'){ c.add('food'); roles.add('lunch'); roles.add('dinner'); if (FANCY.test(cu) || t['diet:vegan'] === 'yes' && /wine/i.test(cu)) roles.add('datenight'); if (/breakfast|diner|pancake|brunch/i.test(cu)) roles.add('breakfast'); if (COMFY.test(cu)) c.add('moto'); }
  if (am === 'cafe' || sh === 'bakery' || sh === 'coffee'){ c.add('food'); c.add('rainy'); roles.add('coffee'); roles.add('breakfast'); roles.add('dessert'); }
  if (am === 'ice_cream' || sh === 'confectionery' || sh === 'chocolate'){ c.add('food'); roles.add('dessert'); }
  if (['bar','pub','biergarten'].includes(am) || /brewery|winery|distillery/.test(t.craft || '') || t.microbrewery === 'yes'){ c.add('music'); c.add('food'); roles.add(/winery/.test(t.craft || '') ? 'winery' : 'brewery'); }
  if (t.craft === 'winery' || to === 'wine_cellar' || sh === 'wine'){ c.add('food'); roles.add('winery'); }
  if (['theatre','music_venue','nightclub','arts_centre','cinema'].includes(am) || t['live_music'] === 'yes'){ c.add('music'); c.add('rainy'); roles.add('music'); }
  if (to === 'museum' || to === 'gallery'){ c.add('history'); c.add('rainy'); roles.add('museum'); }
  if (t.historic && t.historic !== 'memorial' && (t.wikipedia || t.wikidata || to)){ c.add('history'); roles.add('walk'); }
  if (to === 'viewpoint'){ c.add('drives'); c.add('outdoor'); c.add('moto'); roles.add('sunset'); }
  if (t.waterway === 'waterfall'){ c.add('outdoor'); c.add('water'); roles.add('waterfall'); roles.add('walk'); }
  if (t.natural === 'spring'){ c.add('water'); roles.add('spring'); }
  if (t.natural === 'beach' || le === 'beach_resort'){ c.add('water'); roles.add('sunset'); roles.add('picnic'); }
  if (le === 'nature_reserve' || t.boundary === 'protected_area' || t.boundary === 'national_park'){ c.add('outdoor'); c.add('trails'); c.add('wildlife'); roles.add('walk'); roles.add('adventure'); }
  if (le === 'park'){ c.add('outdoor'); roles.add('picnic'); roles.add('walk'); }
  if (le === 'garden'){ c.add('outdoor'); roles.add('garden'); roles.add('walk'); }
  if (to === 'picnic_site'){ c.add('outdoor'); roles.add('picnic'); }
  if (t.highway === 'trailhead'){ c.add('trails'); roles.add('walk'); roles.add('adventure'); }
  if (le === 'slipway' || t.canoe === 'put_in' || t.sport === 'canoe'){ c.add('water'); roles.add('paddle'); roles.add('adventure'); }
  if (to === 'zoo' || to === 'aquarium' || le === 'bird_hide'){ c.add('wildlife'); roles.add('wildlife'); if (to === 'aquarium') c.add('rainy'); }
  if (['antiques','second_hand','art','books','gift','craft'].includes(sh) || am === 'marketplace'){ c.add('shopping'); c.add('rainy'); roles.add(am === 'marketplace' ? 'market' : 'shop'); }
  if (to === 'attraction' && !c.size){ c.add('outdoor'); roles.add('see'); }
  if (t.natural === 'peak' && (t.wikipedia || t.wikidata)){ c.add('outdoor'); c.add('drives'); roles.add('adventure'); roles.add('sunset'); }
  return {cats: [...c], roles: [...roles]};
}
function osmBlurb(t, cats){
  const bits = [];
  const kind = t.tourism === 'viewpoint' ? 'Scenic overlook' : t.waterway === 'waterfall' ? 'Waterfall' : t.natural === 'spring' ? 'Spring' : t.leisure === 'nature_reserve' ? 'Nature preserve' : t.boundary === 'protected_area' ? 'Protected area' : t.tourism === 'museum' ? 'Museum' : t.tourism === 'gallery' ? 'Art gallery' : t.amenity === 'cafe' ? 'Café' : t.amenity === 'ice_cream' ? 'Ice cream' : t.amenity === 'restaurant' ? 'Restaurant' : ['bar','pub'].includes(t.amenity) ? 'Bar & pub' : t.craft === 'brewery' || t.microbrewery === 'yes' ? 'Brewery' : t.craft === 'winery' ? 'Winery' : t.shop === 'antiques' ? 'Antiques' : t.shop === 'second_hand' ? 'Vintage & thrift' : t.shop ? t.shop.replace(/_/g, ' ') : t.leisure === 'park' ? 'Park' : t.leisure === 'garden' ? 'Garden' : t.highway === 'trailhead' ? 'Trailhead' : t.amenity === 'theatre' ? 'Theater' : t.historic ? 'Historic site' : t.tourism === 'attraction' ? 'Attraction' : '';
  if (kind) bits.push(kind.charAt(0).toUpperCase() + kind.slice(1));
  if (t.cuisine) bits.push(t.cuisine.split(';').slice(0, 2).map(x => x.replace(/_/g, ' ')).join(', '));
  if (t.description) bits.push(t.description.slice(0, 140));
  return bits.join(' · ');
}
function osmToPlace(e){
  const t = e.tags || {}; if (!t.name || CODEY.test(t.name)) return null;
  if (t.amenity === 'fast_food' || t.disused || t['disused:amenity']) return null;
  const {cats, roles} = classifyOSM(t); if (!cats.length) return null;
  const lat = e.lat ?? (e.center && e.center.lat), lng = e.lon ?? (e.center && e.center.lon); if (lat == null) return null;
  const addr = [[t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '), t['addr:city'], t['addr:state']].filter(Boolean).join(', ');
  let q = 0; if (t.wikipedia || t.wikidata) q += 3; if (t.website || t['contact:website']) q += 1.5; if (t.opening_hours) q += .5; if (t.phone || t['contact:phone']) q += .4; if (t.tourism) q += 1; if (t.brand || t['brand:wikidata']) q -= 3; if (t.description) q += .4;
  const web = t.website || t['contact:website'] || '';
  return {key: `osm:${e.type}/${e.id}`, src: 'osm', name: t.name, cats, roles, lat, lng, addr, web: /^https?:/.test(web) ? web : web ? 'https://' + web : '', phone: t.phone || t['contact:phone'] || '',
    hours: t.opening_hours ? t.opening_hours.replace(/;\s*/g, ' · ') : '', blurb: osmBlurb(t, cats), q, wikiTitle: (t.wikipedia || '').replace(/^en:/, ''), brand: !!t.brand};
}
const WSKIP = /\b(city|town|village|unincorporated|census-designated|county|school|high school|elementary|radio station|television station|airport|neighborhood|cemetery|railway station|hospital|church in|congregation|stadium|arena|university|college|company|corporation|road|highway in|interstate|state route|bridge)\b/i;
function wikiToPlace(p){
  const d = (p.description || '').toLowerCase(), title = p.title; if (!p.coordinates) return null;
  if (WSKIP.test(d) && !/park|museum|historic district|spring|preserve|garden|trail/.test(d)) return null;
  if (/building|courthouse|city hall|church|temple|cathedral|synagogue|mosque|office|bank|apartment|hotel|ballpark|baseball|football|basketball|soccer|summer camp|camp in|prison|jail|factory|plant|power station|dam\b|mall|shopping center|post office|armory|school/.test(d) && !/museum|park|garden|spring|historic site|landmark/.test(d)) return null;
  const c = new Set(), roles = new Set();
  if (/state park|national park|national forest|wildlife|refuge|preserve|reserve/.test(d)){ c.add('outdoor'); c.add('trails'); c.add('wildlife'); roles.add('walk'); roles.add('adventure'); }
  if (/spring/.test(d) || /spring/i.test(title)){ c.add('water'); roles.add('spring'); }
  if (/river|lake|bay|beach|sound|lagoon|creek/.test(d)){ c.add('water'); roles.add('paddle'); }
  if (/museum|gallery|art center/.test(d)){ c.add('history'); c.add('rainy'); roles.add('museum'); }
  if (/historic|house|mansion|fort|mission|lighthouse|landmark|plantation|district|ruins|depot|mill/.test(d)){ c.add('history'); roles.add('walk'); }
  if (/waterfall|falls/.test(d) || /falls$/i.test(title)){ c.add('outdoor'); c.add('water'); roles.add('waterfall'); roles.add('walk'); }
  if (/garden|arboretum/.test(d)){ c.add('outdoor'); roles.add('garden'); roles.add('walk'); }
  if (/trail|greenway/.test(d)){ c.add('trails'); roles.add('walk'); }
  if (/mountain|peak|summit|overlook|scenic|byway|parkway/.test(d)){ c.add('drives'); c.add('outdoor'); c.add('moto'); roles.add('sunset'); }
  if (/zoo|aquarium/.test(d)){ c.add('wildlife'); c.add('rainy'); roles.add('wildlife'); }
  if (/theatre|theater|opera|music venue|concert hall/.test(d)){ c.add('music'); c.add('rainy'); roles.add('music'); }
  if (/park/.test(d) && !c.size){ c.add('outdoor'); roles.add('picnic'); roles.add('walk'); }
  if (!c.size) return null;
  return {key: 'wiki:' + p.pageid, src: 'wiki', name: title, cats: [...c], roles: [...roles], lat: p.coordinates[0].lat, lng: p.coordinates[0].lon,
    blurb: p.description ? p.description.charAt(0).toUpperCase() + p.description.slice(1) : '', wiki: p.fullurl, q: 3.2 + (p.thumbnail ? .6 : 0),
    img: p.thumbnail ? {src: p.thumbnail.source, by: 'Wikipedia', page: p.fullurl} : null};
}

/* ---------- gather places for an area ---------- */
function ovQuery(lat, lng, rMeters){
  const r = Math.min(rMeters, 48000), r2 = Math.min(rMeters, 24000), a = `(around:${r},${lat},${lng})`, b = `(around:${r2},${lat},${lng})`;
  return `[out:json][timeout:25];(
nwr${a}["tourism"~"^(viewpoint|museum|gallery|zoo|aquarium|attraction|picnic_site)$"]["name"];
nwr${a}["waterway"="waterfall"]["name"];nwr${a}["natural"~"^(spring|beach)$"]["name"];
nwr${a}["leisure"~"^(nature_reserve|garden)$"]["name"];nwr${a}["boundary"~"^(protected_area|national_park)$"]["name"]["protect_class"~"^(1|1a|1b|2|3|4|5)$"];
nwr${a}["highway"="trailhead"]["name"];nwr${a}["craft"~"^(brewery|winery|distillery)$"]["name"];nwr${a}["historic"]["name"]["wikipedia"];
nwr${b}["amenity"~"^(restaurant|cafe|ice_cream|bar|pub|biergarten|theatre|music_venue|marketplace|arts_centre)$"]["name"];
nwr${b}["shop"~"^(antiques|second_hand|art|books|gift|craft|bakery|wine|confectionery|chocolate)$"]["name"];
nwr${b}["leisure"="park"]["name"]["website"];nwr${b}["leisure"="park"]["name"]["wikidata"];
);out center tags 600;`;
}
async function wikiNear(lat, lng, rMiles){
  const pts = [[lat, lng]]; if (rMiles > 12){ const d = Math.min(rMiles, 60) * .55 / 69; pts.push([lat + d, lng], [lat - d, lng], [lat, lng + d / Math.cos(rad(lat))], [lat, lng - d / Math.cos(rad(lat))]); }
  const res = await Promise.all(pts.map(([a, b]) => getJSON(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggscoord=${a}|${b}&ggsradius=10000&ggslimit=50&prop=coordinates|pageimages|description|info&piprop=thumbnail&pithumbsize=480&inprop=url`, {}, 15000).catch(() => null)));
  const m = new Map(); res.forEach(r => r && r.query && Object.values(r.query.pages).forEach(p => m.set(p.pageid, p)));
  return [...m.values()].map(wikiToPlace).filter(Boolean);
}
const norm = s => String(s || '').toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
function merge(lists){
  const out = [];
  for (const p of lists.flat()){
    const dup = out.find(o => (norm(o.name) === norm(p.name) && hav(o, p) < 1.5) || (o.wikiTitle && p.src === 'wiki' && norm(o.wikiTitle) === norm(p.name)) || (p.wikiTitle && o.src === 'wiki' && norm(p.wikiTitle) === norm(o.name)) || (o.src === 'curated' && hav(o, p) < .25 && (norm(p.name).includes(norm(o.name).split(' ')[0]) || norm(o.name).includes(norm(p.name).split(' ')[0]))));
    if (dup){ if (!dup.img && p.img) dup.img = p.img; if (!dup.wiki && p.wiki) dup.wiki = p.wiki; if (!dup.web && p.web) dup.web = p.web; if (!dup.hours && p.hours && dup.src !== 'curated') dup.hours = p.hours; dup.cats = [...new Set(dup.cats.concat(dup.src === 'curated' ? [] : p.cats))]; dup.roles = [...new Set((dup.roles || []).concat(dup.src === 'curated' ? [] : p.roles || []))]; continue; }
    out.push(Object.assign({}, p));
  }
  return out;
}
let loadSeq = 0, status = {osm: 'idle', wiki: 'idle', wv: 'idle'};
const busy = () => status.osm === 'loading' || status.wiki === 'loading' || status.wv === 'loading';
async function loadArea(a, rMiles){
  const seq = ++loadSeq; status = {osm: 'loading', wiki: 'loading', wv: 'loading'};
  const cur = CURATED.filter(p => hav(a, p) <= Math.max(rMiles, 15) * 1.6).map(p => Object.assign({q: 6}, p));
  const parts = {cur, osm: [], wiki: [], wv: []};
  pool = cur.slice(); fillDistances(a); renderExplore();
  const update = () => {
    if (seq !== loadSeq) return;
    pool = merge([parts.cur, parts.wv, parts.osm, parts.wiki]);
    const local = pool.filter(p => !p.brand); if (local.length > 25 || a.home) pool = local;
    fillDistances(a); renderExplore();
  };
  await Promise.all([
    wikiNear(a.lat, a.lng, rMiles).then(x => { parts.wiki = x; status.wiki = 'ok'; }).catch(() => { status.wiki = 'fail'; }).then(update),
    // home base has our own field notes; elsewhere start with the Wikivoyage guide and fill in from OpenStreetMap when it's thin
    (a.home ? Promise.resolve([]) : wikivoyage(a)).then(x => { parts.wv = x; status.wv = 'ok'; }).catch(() => { status.wv = 'fail'; }).then(update)
      .then(() => (a.home || parts.wv.filter(p => p.mi == null || hav(a, p) <= rMiles).length >= 30) ? (status.osm = 'skip') :
        overpass(ovQuery(a.lat, a.lng, rMiles * 1609.344)).then(d => { parts.osm = d.elements.map(osmToPlace).filter(Boolean); status.osm = 'ok'; }).catch(() => { status.osm = 'fail'; }).then(update))]);
  if (seq !== loadSeq) return;
  await fillDistances(a, true);
  if (seq !== loadSeq) return;
  renderExplore(); renderNearby();
}
async function fillDistances(a, osrm){
  pool.forEach(p => { p.mi = hav(a, p); if (p.drive == null) p.est = estSec(p.mi); });
  if (!osrm) return;
  const near = pool.filter(p => !p.approx).sort((x, y) => x.mi - y.mi).slice(0, 90);
  try {
    const coords = [`${a.lng.toFixed(5)},${a.lat.toFixed(5)}`].concat(near.map(p => `${(+p.lng).toFixed(5)},${(+p.lat).toFixed(5)}`)).join(';');
    const d = await getJSON(`https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration`, {}, 15000);
    if (d.code === 'Ok') near.forEach((p, i) => { const s = d.durations[0][i + 1]; if (s != null) p.drive = s; });
  } catch(e){}
}
const driveOf = p => p.approx ? 'in town' : p.drive != null ? fhr(p.drive) + ' drive' : p.mi != null ? (p.mi < .4 ? 'a short walk' : `about ${fhr(p.est)} drive`) : '';

/* ---------- cards ---------- */
const saved = {wish: new Map(), been: new Map()};
function card(p, {compact = false, actions = true} = {}){
  const cat = p.cats[0] || 'outdoor', col = (CAT[cat] || {}).c || '#8ea889';
  const img = p.img ? `<img src="${esc(p.img.src)}" alt="${esc(p.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : `<div class="fg-art" style="--c:${col}">${svg(cat)}</div>`;
  const credit = p.img ? `<span class="fg-cr mono">Photo: <a href="${esc(p.img.page || p.wiki || '#')}" target="_blank" rel="noopener">${esc(p.img.by || 'Wikipedia')}</a>${p.img.lic ? ' · ' + esc(p.img.lic) : ''}</span>` : '';
  const tags = p.cats.slice(0, 3).map(k => `<span class="tag" style="--c:${CAT[k] ? CAT[k].c : col}">${esc(CAT[k] ? CAT[k].n : k)}</span>`).join('');
  const meta = [p.mi != null ? `${p.mi < 10 ? p.mi.toFixed(1) : Math.round(p.mi)} mi` : '', driveOf(p)].filter(Boolean).join(' · ');
  const w = saved.wish.has(p.key), b = saved.been.has(p.key);
  return `<li class="fg${compact ? ' sm' : ''}" data-key="${esc(p.key)}" style="--c:${col}"><div class="fg-media">${img}<span class="fg-no mono">${esc(CAT[cat] ? CAT[cat].n : '')}</span>${credit}</div>
<div class="fg-body"><h3>${esc(p.name)}</h3><p class="fg-meta mono">${esc(meta)}</p>${p.closed_note ? `<p class="fg-warn">${esc(p.closed_note)}</p>` : ''}
${p.blurb ? `<p class="fg-blurb">${esc(p.blurb)}</p>` : ''}
${!compact ? `<dl class="fg-facts">${p.addr ? `<dt>Where</dt><dd>${esc(p.addr)}</dd>` : ''}${p.hours ? `<dt>Hours</dt><dd>${esc(p.hours)}</dd>` : ''}${p.fee ? `<dt>Cost</dt><dd>${esc(p.fee)}</dd>` : ''}${p.phone ? `<dt>Phone</dt><dd><a href="tel:${esc(p.phone.replace(/[^\d+]/g, ''))}">${esc(p.phone)}</a></dd>` : ''}</dl>` : ''}
<div class="fg-tags">${tags}</div>
${actions ? `<div class="fg-acts"><a class="btn sign sm" href="${esc(mapsUrl(p))}" target="_blank" rel="noopener">Directions</a>${p.web ? `<a class="btn ghost sm" href="${esc(p.web)}" target="_blank" rel="noopener">Website</a>` : p.wiki ? `<a class="btn ghost sm" href="${esc(p.wiki)}" target="_blank" rel="noopener">Read about it</a>` : ''}
<button class="btn ghost sm" data-act="wish" aria-pressed="${w}">${w ? '★ On our list' : '☆ Someday'}</button><button class="btn ghost sm" data-act="been" aria-pressed="${b}">${b ? '✓ Been there' : '✓ Been there?'}</button>${p.img ? '<button class="btn ghost sm" data-act="postcard">Postcard</button>' : ''}</div>` : ''}
</div></li>`;
}
const mapsUrl = p => p.maps || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.addr ? p.name + ', ' + p.addr : `${(+p.lat).toFixed(5)},${(+p.lng).toFixed(5)}`));
const byKey = k => pool.find(p => p.key === k) || CURATED.find(p => p.key === k) || planIndex.get(k);
const planIndex = new Map();

/* ---------- explore ---------- */
let map, layer, areaMarker, radiusCircle;
const listEl = $('[data-e=list]'), countEl = $('[data-e=count]');
function moodChips(){
  $('[data-e=moods]').innerHTML = `<button class="chip" data-m="" aria-pressed="${!moods.size}" style="--b:var(--cream)">Everything</button>` + CATS.map(([k, n, c]) => `<button class="chip" data-m="${k}" aria-pressed="${moods.has(k)}" style="--b:${c}">${esc(n)}</button>`).join('');
}
function filtered(){
  return pool.filter(p => p.mi == null || p.mi <= exRadius).filter(p => !moods.size || p.cats.some(c => moods.has(c)))
    .sort((a, b) => score(b) - score(a));
}
const score = p => (p.q || 0) + (p.src === 'curated' ? 2 : 0) + (p.img ? .8 : 0) - Math.min(p.mi || 0, 120) / 12;
function renderExplore(){
  const list = filtered();
  const st = busy() ? ' · still scouting…' : '';
  countEl.textContent = list.length ? `${list.length} place${list.length === 1 ? '' : 's'} within ${exRadius} miles of ${area.short || area.name}${st}` : (busy() ? 'Scouting the area…' : `Nothing matched within ${exRadius} miles. Try more miles or another mood.`);
  listEl.innerHTML = list.slice(0, shown).map(p => card(p)).join('');
  $('[data-e=more]').hidden = list.length <= shown;
  drawMap(list.slice(0, 150));
}
function initMap(){
  if (!window.L || map) return;
  map = DC.baseMap($('#tbmap')); map.setView([area.lat, area.lng], 10); layer = L.layerGroup().addTo(map);
  map.on('click', async e => {
    const {lat, lng} = e.latlng; setArea({name: 'Dropped pin', short: 'the pin', lat, lng}, true);
    try { const r = await nominatim(`reverse?lat=${lat}&lon=${lng}&zoom=10`); const ad = r.address || {}; const nm = [ad.city || ad.town || ad.village || ad.hamlet || ad.county, ad.state].filter(Boolean).join(', '); if (nm){ area.name = nm; area.short = (ad.city || ad.town || ad.village || ad.hamlet || ad.county); showArea(); } } catch(e){}
  });
}
function drawMap(list){
  if (!map) return; layer.clearLayers();
  if (areaMarker) areaMarker.remove(); if (radiusCircle) radiusCircle.remove();
  areaMarker = L.marker([area.lat, area.lng], {icon: L.divIcon({className: 'tb-home', html: '<span>★</span>', iconSize: [34, 34], iconAnchor: [17, 17]}), title: area.name, keyboard: false}).addTo(map);
  radiusCircle = L.circle([area.lat, area.lng], {radius: exRadius * 1609.344, color: '#d9a443', weight: 1.5, dashArray: '5 6', fill: false, interactive: false}).addTo(map);
  list.filter(p => !p.approx).forEach(p => {
    const c = CAT[p.cats[0]] || {c: '#8ea889'};
    const m = L.marker([p.lat, p.lng], {icon: L.divIcon({className: 'tb-pin', html: `<span style="--c:${c.c}">${svg(p.cats[0])}</span>`, iconSize: [30, 30], iconAnchor: [15, 28]}), title: p.name, alt: p.name});
    m.bindPopup(`<div class="tb-pop"><b>${esc(p.name)}</b><span class="mono">${esc(driveOf(p))}</span>${p.blurb ? `<p>${esc(p.blurb.slice(0, 140))}${p.blurb.length > 140 ? '…' : ''}</p>` : ''}<p class="tb-pop-a"><a href="${esc(mapsUrl(p))}" target="_blank" rel="noopener">Directions ▸</a>${p.web ? ` <a href="${esc(p.web)}" target="_blank" rel="noopener">Website ▸</a>` : ''}</p></div>`, {maxWidth: 260});
    layer.addLayer(m);
  });
  map.fitBounds(L.latLng(area.lat, area.lng).toBounds(exRadius * 1609.344 * 2), {padding: [10, 10]});
}
$('[data-e=moods]').addEventListener('click', e => {
  const b = e.target.closest('[data-m]'); if (!b) return; const k = b.dataset.m;
  if (!k) moods.clear(); else if (moods.has(k)) moods.delete(k); else moods.add(k);
  store.set('moods', [...moods]); moodChips(); shown = 18; renderExplore();
});
$('[data-e=more]').onclick = () => { shown += 18; renderExplore(); };
const exR = $('[data-e=radius]');
exR.addEventListener('input', () => { exRadius = +exR.value; $('[data-e=rlabel]').textContent = exRadius + ' miles'; renderExplore(); });
let refetchT; exR.addEventListener('change', () => { clearTimeout(refetchT); refetchT = setTimeout(() => loadArea(area, exRadius), 300); });

/* ---------- area picking ---------- */
function showArea(){
  $$('[data-tb=areaname],[data-tb=areaname2]').forEach(el => el.textContent = area.name);
  $('[data-tb=areashort]').textContent = area.short || area.name;
  $('[data-tb=coords]').textContent = `${Math.abs(area.lat).toFixed(2)}° ${area.lat >= 0 ? 'N' : 'S'}, ${Math.abs(area.lng).toFixed(2)}° ${area.lng >= 0 ? 'E' : 'W'}`;
  $('.tb-area').classList.toggle('away', !area.home);
}
function setArea(a, keepView){
  area = Object.assign({home: false}, a); showArea(); weather(area); loadArea(area, exRadius);
  if (!keepView) document.getElementById('explore').scrollIntoView({behavior: RM ? 'auto' : 'smooth', block: 'start'});
}
$('[data-tb=where]').addEventListener('submit', async e => {
  e.preventDefault(); const q = new FormData(e.target).get('q').trim(); if (!q) return;
  toast('Looking up ' + q + '…');
  try {
    const r = await nominatim('search?limit=1&addressdetails=1&q=' + encodeURIComponent(q));
    if (!r.length){ toast("Couldn't find that place. Try adding the state."); return; }
    const ad = r[0].address || {}, short = ad.city || ad.town || ad.village || ad.national_park || r[0].name || q;
    const nm = [short, ad.state_code || ad.state].filter(Boolean).join(', ');
    setArea({name: nm || r[0].display_name.split(',').slice(0, 2).join(','), short, state: ad.state, lat: +r[0].lat, lng: +r[0].lon}, true);
    document.getElementById('plan').scrollIntoView({behavior: RM ? 'auto' : 'smooth', block: 'start'});
  } catch(err){ toast('The map search is busy. Try again in a moment.'); }
});
$('[data-tb=home]').onclick = () => { $('#tb-q').value = ''; setArea(HOME, true); toast('Back home in High Springs.'); };
$('[data-tb=locate]').onclick = () => {
  if (!navigator.geolocation){ toast('This device can’t share its location.'); return; }
  toast('Finding where you are…');
  navigator.geolocation.getCurrentPosition(async pos => {
    const {latitude: lat, longitude: lng} = pos.coords; let nm = 'Where we are now', short = 'here';
    try { const r = await nominatim(`reverse?lat=${lat}&lon=${lng}&zoom=10`); const ad = r.address || {}; short = ad.city || ad.town || ad.village || ad.hamlet || ad.county || short; nm = [short, ad.state].filter(Boolean).join(', ') || nm; } catch(e){}
    setArea({name: nm, short, lat, lng}, true); toast('Got it: ' + nm);
  }, () => toast('Location is turned off. You can type a town instead.'), {enableHighAccuracy: false, timeout: 12000, maximumAge: 600000});
};
const bigBtn = $('[data-tb=big]');
function bigprint(on){ document.body.classList.toggle('bigprint', on); bigBtn.setAttribute('aria-pressed', String(on)); store.set('big', on); }
bigBtn.onclick = () => bigprint(!document.body.classList.contains('bigprint'));
bigprint(store.get('big', false));

/* ---------- weather (Open-Meteo) ---------- */
const WMO = c => c === 0 ? ['☀', 'Clear'] : c <= 2 ? ['🌤', 'Partly cloudy'] : c === 3 ? ['☁', 'Cloudy'] : c <= 48 ? ['🌫', 'Fog'] : c <= 57 ? ['🌦', 'Drizzle'] : c <= 67 ? ['🌧', 'Rain'] : c <= 77 ? ['🌨', 'Snow'] : c <= 82 ? ['🌧', 'Showers'] : c <= 86 ? ['🌨', 'Snow showers'] : ['⛈', 'Thunderstorms'];
let wx = null;
async function weather(a){
  const box = $('.wx-days'); 
  try {
    wx = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${a.lat.toFixed(3)}&longitude=${a.lng.toFixed(3)}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunset,sunrise&temperature_unit=fahrenheit&timezone=auto&forecast_days=16`, {}, 12000);
    const d = wx.daily, days = d.time.slice(0, 4).map((t, i) => { const [ic, w] = WMO(d.weather_code[i]); const dt = new Date(t + 'T12:00:00');
      return `<div class="wx-d"><span class="mono">${i ? dt.toLocaleDateString('en-US', {weekday: 'short'}) : 'Today'}</span><b aria-hidden="true">${ic}</b><span class="sr">${w}</span><span>${Math.round(d.temperature_2m_max[i])}° / ${Math.round(d.temperature_2m_min[i])}°</span><small class="mono">${d.precipitation_probability_max[i] ?? 0}% rain</small></div>`; }).join('');
    const ss = new Date(d.sunset[0]); const now = wx.current;
    box.innerHTML = `<div class="wx-now"><b>${Math.round(now.temperature_2m)}°F</b><span>${WMO(now.weather_code)[1]} in ${esc(a.short || a.name)}</span><span class="mono">Sunset ${ss.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'})}</span></div>${days}`;
    const rainy = (d.precipitation_probability_max[0] || 0) >= 60; const rc = $('[data-p=rainy]'); if (rainy && !rc.dataset.touched){ rc.checked = true; }
  } catch(e){ box.innerHTML = '<span class="mono">Weather is taking a break. Look up, it\'s probably nice.</span>'; }
}
function dayWx(date){
  if (!wx) return null; const i = wx.daily.time.indexOf(date); if (i < 0) return null;
  return {code: wx.daily.weather_code[i], hi: wx.daily.temperature_2m_max[i], lo: wx.daily.temperature_2m_min[i], rain: wx.daily.precipitation_probability_max[i], sunset: wx.daily.sunset[i], sunrise: wx.daily.sunrise[i]};
}
function sunsetCalc(date, lat, lng){ // NOAA approximation, local browser time
  const d = new Date(date + 'T12:00:00'), N = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (N - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(rad(90.833)) / (Math.cos(rad(lat)) * Math.cos(dec)) - Math.tan(rad(lat)) * Math.tan(dec));
  const utcMin = 720 - 4 * (lng - ha * 180 / Math.PI) - eq; const u = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0)); u.setUTCMinutes(utcMin); return u;
}

/* ---------- Plan an adventure ---------- */
const TEMPLATES = {
  romantic:    {morning: [['coffee','breakfast'], ['garden','waterfall','spring','walk']], afternoon: [['lunch'], ['spring','paddle','winery','shop','museum','waterfall','garden']], evening: [['sunset','walk','wildlife'], ['datenight','dinner'], ['dessert','music']]},
  adventurous: {morning: [['breakfast','coffee'], ['adventure','paddle','spring','walk']], afternoon: [['lunch'], ['wildlife','waterfall','adventure','walk','spring']], evening: [['brewery','music','sunset'], ['dinner']]},
  relaxed:     {morning: [['coffee','breakfast'], ['museum','garden','market','shop']], afternoon: [['lunch'], ['shop','picnic','spring','drive','museum']], evening: [['dinner','datenight'], ['dessert','sunset']]}};
const INDOOR = new Set(['museum','shop','market','music','coffee','breakfast','lunch','dinner','datenight','dessert','brewery','winery']);
const ROLE_LABEL = {coffee: 'Coffee & pastry', breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', datenight: 'Date-night dinner', dessert: 'Something sweet', brewery: 'A cold one', winery: 'Wine tasting', music: 'Live music', sunset: 'Sunset & golden hour', walk: 'A good walk', garden: 'Garden stroll', waterfall: 'Waterfall', spring: 'Springs time', paddle: 'On the water', adventure: 'The big adventure', wildlife: 'Wildlife watch', shop: 'Antiques & browsing', market: 'Market', museum: 'Museum & history', picnic: 'Picnic spot', drive: 'Scenic drive', see: 'Worth a look'};
const SLOT = {morning: ['Morning', '☀', '9:00 AM'], afternoon: ['Afternoon', '⛰', '12:30 PM'], evening: ['Evening', '🔥', '']};
let vibe = store.get('vibe', 'romantic'), plen = 1, plan = null;
$$('.vibe').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vibe === vibe)));
$('.vibe-row').addEventListener('click', e => { const b = e.target.closest('.vibe'); if (!b) return; vibe = b.dataset.vibe; store.set('vibe', vibe); $$('.vibe').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
$('.seg').addEventListener('click', e => { const b = e.target.closest('[data-len]'); if (!b) return; plen = +b.dataset.len; $$('.seg [data-len]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
const pdate = $('[data-p=date]'); { const d = new Date(); const sat = new Date(d); sat.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); pdate.value = sat.toLocaleDateString('en-CA'); pdate.min = d.toLocaleDateString('en-CA'); }
const pR = $('[data-p=radius]'); pR.addEventListener('input', () => $('[data-p=rlabel]').textContent = pR.value + ' miles');
$('[data-p=rainy]').addEventListener('change', e => e.target.dataset.touched = '1');

function candidates(roles, used, near, radius, rainy){
  return pool.filter(p => !used.has(p.key) && !p.closed_note && (p.mi == null || p.mi <= radius) && (p.roles || []).some(r => roles.includes(r)))
    .filter(p => !rainy || (p.roles || []).some(r => INDOOR.has(r) && roles.includes(r)) || p.cats.includes('rainy'))
    .map(p => { const rIdx = Math.min(...(p.roles || []).filter(r => roles.includes(r)).map(r => roles.indexOf(r)));
      let s = (p.q || 0) + (p.src === 'curated' ? 2.5 : 0) + (p.vibes && p.vibes.includes(vibe) ? 2 : 0) + (p.img ? .6 : 0) - rIdx * .5 + (p.season && p.season.includes(seasonNow()) ? .8 : 0);
      if (near) s -= hav(near, p) / 6; else s -= (p.mi || 0) / 10;
      if (!roles.includes('datenight') && (p.roles || []).includes('datenight') && vibe !== 'adventurous') s -= 4; // save the special dinner spot for dinner
      return {p, s}; }).sort((a, b) => b.s - a.s);
}
function pick(roles, used, near, radius, rainy){
  const c = candidates(roles, used, near, radius, rainy); if (!c.length) return null;
  const top = c.slice(0, Math.min(4, c.length)); const w = top.map((x, i) => 1 / (i + 1)); let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < top.length; i++){ r -= w[i]; if (r <= 0) return {p: top[i].p, roles}; } return {p: top[0].p, roles};
}
const stopOf = (p, roles) => { const role = (p.roles || []).find(r => roles.includes(r)) || roles[0]; planIndex.set(p.key, p);
  return {k: p.key, name: p.name, lat: +p.lat, lng: +p.lng, cat: p.cats[0], role, roles, addr: p.addr || '', web: p.web || p.wiki || '', maps: mapsUrl(p), img: p.img ? p.img.src : '', blurb: (p.blurb || '').slice(0, 260), hours: p.hours || ''}; };
async function generate(){
  const st = $('[data-p=status]'), radius = +pR.value, rainy = $('[data-p=rainy]').checked;
  st.textContent = 'Scouting real places near ' + area.name + '…';
  for (let i = 0; i < 40 && busy() && (pool.length < 25 || status.wv === 'loading'); i++) await sleep(250);
  if (radius > exRadius + 4 && pool.length < 30){ await loadArea(area, radius); }
  const used = new Set(), days = [];
  for (let d = 0; d < plen; d++){
    const date = new Date(pdate.value + 'T12:00:00'); date.setDate(date.getDate() + d); const ds = date.toLocaleDateString('en-CA');
    const w = dayWx(ds), wet = rainy || (w && w.rain >= 70);
    const slots = {}; let near = null;
    for (const [slot, steps] of Object.entries(TEMPLATES[vibe])){
      slots[slot] = [];
      for (const roles of steps){
        let got = pick(roles, used, near, radius, wet && !roles.every(r => INDOOR.has(r)) ? true : false);
        if (!got && wet) got = pick(['museum','shop','music','market','coffee'], used, near, radius, false);
        if (!got) continue; used.add(got.p.key); near = got.p; slots[slot].push(stopOf(got.p, roles));
      }
    }
    days.push({date: ds, wet: !!wet, slots});
  }
  const n = days.reduce((a, d) => a + Object.values(d.slots).flat().length, 0);
  if (!n){ st.textContent = `Your buddy came up empty within ${radius} miles. Try more miles, or turn off rainy-day mode.`; return; }
  plan = {id: null, title: `${{romantic: 'A romantic', adventurous: 'An adventurous', relaxed: 'A relaxed'}[vibe]} ${plen > 1 ? 'weekend' : 'day'} in ${area.short || area.name}`, area: area.name, lat: area.lat, lng: area.lng, start_date: pdate.value, vibe, days, notes: ''};
  st.textContent = `${n} stops picked from ${pool.length} real places. Swap anything you like.`;
  renderPlan();
}
$('[data-p=go]').onclick = generate;
function slotTime(slot, day){
  if (slot !== 'evening') return SLOT[slot][2];
  const w = dayWx(day.date); const ss = w ? new Date(w.sunset) : sunsetCalc(day.date, plan.lat, plan.lng);
  return 'Sunset ' + ss.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'});
}
function legs(stops){ let out = [], prev = {lat: plan.lat, lng: plan.lng}; stops.forEach(s => { out.push(hav(prev, s)); prev = s; }); return out; }
function renderPlan(readOnly){
  const out = $('[data-p=out]'); if (!plan){ return; }
  const all = plan.days.flatMap(d => Object.values(d.slots).flat());
  const ls = legs(all), totalMi = ls.reduce((a, b) => a + b, 0) + (all.length ? hav(all[all.length - 1], plan) : 0);
  let idx = 0;
  const dayHtml = plan.days.map((d, di) => { const w = dayWx(d.date);
    const wxs = w ? `<span class="tk-wx">${WMO(w.code)[0]} ${Math.round(w.hi)}° / ${Math.round(w.lo)}° · ${w.rain ?? 0}% rain</span>` : '';
    return `<div class="tk-day"><div class="tk-day-h"><b>${plan.days.length > 1 ? `Day ${di + 1} · ` : ''}${esc(new Date(d.date + 'T12:00:00').toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'}))}</b>${wxs}${d.wet ? '<span class="tk-rain mono">Rainy-day picks</span>' : ''}</div>
${Object.entries(d.slots).map(([slot, stops]) => `<div class="tk-slot"><div class="tk-slot-h"><span class="tk-ic" aria-hidden="true">${SLOT[slot][1]}</span><b>${SLOT[slot][0]}</b><span class="mono">${esc(slotTime(slot, d))}</span></div>
<ol class="tk-stops">${stops.map((s, si) => { const leg = ls[idx++]; return `<li class="tk-stop" data-d="${di}" data-s="${slot}" data-i="${si}">
<span class="tk-leg mono">${leg != null ? (leg < .3 ? 'walk over' : `${leg < 10 ? leg.toFixed(1) : Math.round(leg)} mi`) : ''}</span>
<div class="tk-card">${s.img ? `<img src="${esc(s.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<div class="fg-art sm" style="--c:${(CAT[s.cat] || {}).c || '#8ea889'}">${svg(s.cat)}</div>`}
<div class="tk-txt"><span class="tk-role mono">${esc(ROLE_LABEL[s.role] || '')}</span><h4>${esc(s.name)}</h4>${s.blurb ? `<p>${esc(s.blurb)}</p>` : ''}${s.hours ? `<p class="mono small">Hours: ${esc(s.hours)}</p>` : ''}
<div class="tk-acts"><a href="${esc(s.maps)}" target="_blank" rel="noopener">Directions ▸</a>${s.web ? `<a href="${esc(s.web)}" target="_blank" rel="noopener">Website ▸</a>` : ''}${readOnly ? '' : `<button type="button" data-t="swap">↻ Another idea</button><button type="button" data-t="drop" aria-label="Remove ${esc(s.name)}">✕ Remove</button>`}</div></div></div></li>`; }).join('') || '<li class="tk-none mono">Free time. Nothing nearby fit, so this one is yours.</li>'}</ol></div>`).join('')}</div>`; }).join('');
  out.innerHTML = `<div class="tk"><div class="tk-top"><div><p class="mono tk-k">Admit two · ${esc({romantic: 'Romantic', adventurous: 'Adventurous', relaxed: 'Relaxed'}[plan.vibe] || '')} · ${plan.days.length > 1 ? 'Weekend' : 'Day trip'}</p>
${readOnly ? `<h3>${esc(plan.title)}</h3>` : `<label class="sr" for="tk-title">Plan name</label><textarea id="tk-title" class="tk-title" rows="2" maxlength="120">${esc(plan.title)}</textarea>`}
<p class="mono tk-sub">${esc(plan.area)} · ${all.length} stops · about ${Math.round(totalMi)} miles round trip</p></div><div class="tk-punch" aria-hidden="true">No. ${String(DC.hash(plan.title) % 9000 + 1000)}</div></div>
${dayHtml}
<div class="tk-foot">${readOnly ? '' : `<button class="btn sign" data-t="save">${plan.id ? 'Update this trip ticket' : 'Save to our trip tickets'}</button><button class="btn ghost" data-t="again">↻ Shuffle the whole plan</button>`}
<a class="btn ghost" data-t="route" target="_blank" rel="noopener" href="${esc(routeUrl(all))}">Route in Google Maps</a><button class="btn ghost" data-t="share">Share this plan</button>${all.some(s => s.img) ? '<button class="btn ghost" data-t="postcard">Postcard</button>' : ''}<button class="btn ghost" data-t="print">Print</button>${readOnly ? '<button class="btn sign" data-t="copy">Save a copy</button>' : ''}</div></div>`;
}
function routeUrl(stops){
  const u = new URL('https://www.google.com/maps/dir/'); u.searchParams.set('api', '1');
  const o = `${plan.lat.toFixed(5)},${plan.lng.toFixed(5)}`; u.searchParams.set('origin', o); u.searchParams.set('destination', o);
  if (stops.length) u.searchParams.set('waypoints', stops.slice(0, 9).map(s => `${s.lat.toFixed(5)},${s.lng.toFixed(5)}`).join('|'));
  u.searchParams.set('travelmode', 'driving'); return u.toString();
}
$('[data-p=out]').addEventListener('input', e => { if (e.target.id === 'tk-title' && plan) plan.title = e.target.value; });
$('[data-p=out]').addEventListener('click', async e => {
  const b = e.target.closest('[data-t]'); if (!b || !plan) return; const t = b.dataset.t;
  if (t === 'swap' || t === 'drop'){
    const li = b.closest('.tk-stop'), d = plan.days[+li.dataset.d], arr = d.slots[li.dataset.s], i = +li.dataset.i;
    if (t === 'drop'){ arr.splice(i, 1); renderPlan(); return; }
    const used = new Set(plan.days.flatMap(x => Object.values(x.slots).flat().map(s => s.k))); const cur = arr[i];
    const prev = arr[i - 1] || null; const got = pick(cur.roles || [cur.role], used, prev, +pR.value, d.wet) || pick(Object.keys(ROLE_LABEL), used, prev, +pR.value, d.wet);
    if (!got){ toast('No other ideas nearby for that one.'); return; } arr[i] = stopOf(got.p, cur.roles || [cur.role]); renderPlan(); 
    const n = $(`.tk-stop[data-d="${li.dataset.d}"][data-s="${li.dataset.s}"][data-i="${i}"] [data-t=swap]`); n && n.focus(); return;
  }
  if (t === 'again'){ generate(); return; }
  if (t === 'print'){ window.print(); return; }
  if (t === 'share'){ DC.share({title: plan.title, text: plan.title + ' · planned with Travel Buddy', link: shareLink(plan)}); return; }
  if (t === 'postcard'){ const s = plan.days.flatMap(x => Object.values(x.slots).flat()).find(x => x.img); DC.postcard({path_display: s.img, title: s.name}, {title: (area.short || plan.area.split(',')[0])}); return; }
  if (t === 'save' || t === 'copy'){ if (t === 'copy') plan.id = null; savePlan(); return; }
});
function shareLink(p){
  const slim = {t: p.title, a: p.area, la: +p.lat.toFixed(4), ln: +p.lng.toFixed(4), d: p.start_date, v: p.vibe, ds: p.days.map(d => ({d: d.date, w: d.wet ? 1 : 0, s: Object.fromEntries(Object.entries(d.slots).map(([k, v]) => [k, v.map(s => [s.name, +s.lat.toFixed(5), +s.lng.toFixed(5), s.cat, s.role, s.maps, s.web, s.img, (s.blurb || '').slice(0, 140)])]))}))};
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(slim)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return location.origin + location.pathname + '?plan=' + b64 + '#plan';
}
function readShared(s){
  try { const j = JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));
    return {id: null, title: j.t, area: j.a, lat: j.la, lng: j.ln, start_date: j.d, vibe: j.v, notes: '', days: j.ds.map(d => ({date: d.d, wet: !!d.w, slots: Object.fromEntries(Object.entries(d.s).map(([k, v]) => [k, v.map(x => ({k: 'pin:' + x[1] + ',' + x[2], name: x[0], lat: x[1], lng: x[2], cat: x[3], role: x[4], roles: [x[4]], maps: x[5], web: x[6], img: x[7], blurb: x[8]}))]))}))};
  } catch(e){ return null; }
}

/* ---------- sign in + saving ---------- */
function needLogin(then){
  if (admin){ then(); return; }
  const m = modal(`<div class="tb-login"><p class="kicker mono">Ranger station</p><h2>Sign in to save</h2><p class="sub">Saving to your shared lists needs Dale's login (or Reese's). Everything else on this page works without it.</p>
<form data-login><label><span>Email</span><input name="email" type="email" autocomplete="username" required></label><label><span>Password</span><input name="password" type="password" autocomplete="current-password" required></label><button class="btn sign" type="submit">Sign in ▸</button><p class="mono small" data-msg aria-live="polite"></p></form></div>`, {label: 'Sign in'});
  $('[data-login]', m.el).onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), msg = $('[data-msg]', m.el); msg.textContent = 'Checking…';
    const {data, error} = await sb.auth.signInWithPassword({email: f.get('email').trim(), password: f.get('password')});
    if (error){ msg.textContent = 'That email and password didn’t match.'; return; }
    me = (data.user.email || '').toLowerCase(); const r = await sb.rpc('is_admin'); admin = r.data === true;
    if (!admin){ msg.textContent = 'This account can’t save here.'; await sb.auth.signOut(); return; }
    m.close(); toast('Welcome back, ' + who(me) + '.'); await loadLists(); renderExplore(); then();
  };
}
async function savePlan(){
  needLogin(async () => {
    const row = {title: (plan.title || 'Our adventure').slice(0, 200), area: plan.area, lat: plan.lat, lng: plan.lng, start_date: plan.start_date || null, vibe: plan.vibe, days: plan.days, notes: plan.notes || null, updated_at: new Date().toISOString()};
    const r = plan.id ? await sb.from('buddy_plans').update(row).eq('id', plan.id).select().single() : await sb.from('buddy_plans').insert(row).select().single();
    if (r.error){ toast('Could not save: ' + r.error.message); return; }
    plan.id = r.data.id; toast('Saved to your trip tickets.'); renderPlan(); loadLists();
  });
}
async function toggleSave(kind, p){
  needLogin(async () => {
    const has = saved[kind].get(p.key);
    if (has){ const r = await sb.from('buddy_places').delete().eq('id', has.id); if (r.error){ toast(r.error.message); return; } toast(kind === 'wish' ? 'Taken off the someday list.' : 'Removed from been there.'); }
    else {
      let visited = null, album = null;
      if (kind === 'been'){ const res = await beenDialog(p); if (!res) return; visited = res.date; album = res.album; }
      const row = {kind, place_key: p.key, name: p.name.slice(0, 200), category: p.cats ? p.cats[0] : null, lat: p.lat, lng: p.lng, address: p.addr || null, url: p.web || p.wiki || null, maps_url: mapsUrl(p), img: p.img ? p.img.src : null, area: area.name, visited_on: visited, album_id: album};
      const r = await sb.from('buddy_places').insert(row).select().single(); if (r.error){ toast(r.error.message); return; }
      if (kind === 'been' && saved.wish.get(p.key)) await sb.from('buddy_places').delete().eq('id', saved.wish.get(p.key).id);
      toast(kind === 'wish' ? 'Added to the someday list.' : 'Stamped! Logged in been there.');
    }
    await loadLists(); renderExplore(); renderSeason();
  });
}
let albums = [];
function beenDialog(p){
  return new Promise(res => {
    const today = new Date().toLocaleDateString('en-CA');
    const m = modal(`<div class="tb-been"><p class="kicker mono">Passport stamp</p><h2>${esc(p.name)}</h2><form data-been><label><span>When did you go?</span><input type="date" name="date" value="${today}" max="${today}"></label>
<label><span>Album with the photos (optional)</span><select name="album"><option value="">No album yet</option>${albums.map(a => `<option value="${a.id}">${esc(a.title)}</option>`).join('')}</select></label><button class="btn sign" type="submit">Stamp it ✓</button></form></div>`, {label: 'Been there', onClose: () => res(null)});
    $('[data-been]', m.el).onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); const v = {date: f.get('date') || null, album: f.get('album') || null}; res(v); m.close(); };
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest('.fg [data-act]'); if (!b) return; const key = b.closest('.fg').dataset.key; const p = byKey(key); if (!p) return;
  if (b.dataset.act === 'postcard'){ DC.postcard({path_display: p.img.src, title: p.name}, {title: p.name.replace(/ State Park| Park|The /g, '').slice(0, 22)}); return; }
  toggleSave(b.dataset.act, p);
});

/* ---------- lists ---------- */
let plans = [];
async function loadLists(){
  const whoEl = $('[data-l=who]');
  if (!admin){ whoEl.innerHTML = `<button class="btn ghost sm" data-l="login">Sign in to see your lists</button>`; $('[data-l=login]').onclick = () => needLogin(() => {}); return; }
  whoEl.innerHTML = `<p class="mono small">Signed in as ${esc(who(me))}</p>`;
  const [pl, pr, al] = await Promise.all([sb.from('buddy_places').select('*').order('created_at', {ascending: false}), sb.from('buddy_plans').select('*').order('created_at', {ascending: false}), sb.from('albums').select('id,slug,title').order('start_date', {ascending: false, nullsFirst: false})]);
  albums = al.data || []; plans = pr.data || [];
  saved.wish = new Map(); saved.been = new Map(); (pl.data || []).forEach(r => saved[r.kind].set(r.place_key, r));
  const aslug = new Map(albums.map(a => [a.id, a]));
  const row = r => `<li class="lrow" data-id="${r.id}">${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<div class="fg-art xs" style="--c:${(CAT[r.category] || {}).c || '#8ea889'}">${svg(r.category)}</div>`}
<div><b>${esc(r.name)}</b><span class="mono small">${esc([r.area, r.kind === 'been' && r.visited_on ? fdate(r.visited_on) : '', 'added by ' + who(r.added_by)].filter(Boolean).join(' · '))}</span>
<span class="lacts"><a href="${esc(r.maps_url || '#')}" target="_blank" rel="noopener">Directions</a>${r.album_id && aslug.get(r.album_id) ? `<a href="album.html?a=${esc(aslug.get(r.album_id).slug)}">See the photos ▸</a>` : ''}${r.kind === 'wish' ? '<button data-l="stamp">✓ We went!</button>' : ''}<button data-l="del" aria-label="Remove ${esc(r.name)}">Remove</button></span></div>
${r.kind === 'been' ? `<span class="lstamp">${DC.stamp({code: r.place_key, name: r.name, short_name: r.name.replace(/ State Park| Park/g, '').slice(0, 18), kind: '', states: (r.area || '').split(',').pop().trim()}, r.visited_on)}</span>` : ''}</li>`;
  const w = [...saved.wish.values()], bn = [...saved.been.values()];
  $('[data-l=wish]').innerHTML = w.length ? w.map(row).join('') : '<li class="empty">Nothing yet. Tap ☆ Someday on any place.</li>';
  $('[data-l=been]').innerHTML = bn.length ? bn.map(row).join('') : '<li class="empty">Nothing yet. Tap ✓ Been there on any place.</li>';
  $('[data-l=plans]').innerHTML = plans.length ? plans.map(p => `<li class="lrow plan" data-pid="${p.id}"><div class="tk-mini mono" aria-hidden="true">🎟</div><div><b>${esc(p.title)}</b><span class="mono small">${esc([p.area, p.start_date ? fdate(p.start_date) : '', who(p.added_by)].filter(Boolean).join(' · '))}</span><span class="lacts"><button data-l="open">Open ▸</button><button data-l="delplan" aria-label="Delete ${esc(p.title)}">Delete</button></span></div></li>`).join('') : '<li class="empty">No saved plans yet.</li>';
}
$('.lists-grid').addEventListener('click', async e => {
  const b = e.target.closest('[data-l]'); if (!b) return; const li = b.closest('li'); const a = b.dataset.l;
  if (a === 'del'){ if (!confirm('Remove this place from the list?')) return; const r = await sb.from('buddy_places').delete().eq('id', li.dataset.id); if (r.error) toast(r.error.message); await loadLists(); renderExplore(); }
  if (a === 'stamp'){ const r = [...saved.wish.values()].find(x => x.id === li.dataset.id); const p = byKey(r.place_key) || {key: r.place_key, name: r.name, lat: r.lat, lng: r.lng, addr: r.address, web: r.url, maps: r.maps_url, cats: [r.category || 'outdoor'], img: r.img ? {src: r.img} : null}; toggleSave('been', p); }
  if (a === 'delplan'){ if (!confirm('Delete this trip ticket?')) return; const r = await sb.from('buddy_plans').delete().eq('id', li.dataset.pid); if (r.error) toast(r.error.message); await loadLists(); }
  if (a === 'open'){ const p = plans.find(x => x.id === li.dataset.pid); plan = {id: p.id, title: p.title, area: p.area, lat: p.lat, lng: p.lng, start_date: p.start_date, vibe: p.vibe, days: p.days, notes: p.notes};
    plan.days.forEach(d => Object.values(d.slots).flat().forEach(s => planIndex.set(s.k, s))); renderPlan(); document.getElementById('plan').scrollIntoView({behavior: RM ? 'auto' : 'smooth'}); }
});

/* ---------- surprise us ---------- */
const hrs = $('[data-s=hours]'); hrs.addEventListener('input', () => $('[data-s=hlabel]').textContent = (+hrs.value === 1 ? '1 hour' : hrs.value + ' hours'));
$('[data-s=spin]').onclick = async () => {
  const out = $('[data-s=out]'), maxS = +hrs.value * 3600, needle = $('.needle');
  const cands = CURATED.filter(p => !p.closed_note && !saved.been.has(p.key) && !(p.cats.length === 1 && p.cats[0] === 'food') && (p.roles || []).some(r => !['coffee','breakfast','lunch','dinner','dessert','brewery'].includes(r)))
    .map(p => Object.assign({}, p, {mi: hav(HOME, p)})).filter(p => p.mi > 3 && estSec(p.mi) <= maxS * 1.15);
  if (!cands.length){ out.innerHTML = '<p>Nothing new that close. Give it more time on the slider.</p>'; return; }
  const p = shuffle(cands)[0];
  const ang = Math.atan2(p.lng - HOME.lng, p.lat - HOME.lat) * 180 / Math.PI;
  needle.style.setProperty('--a', (RM ? ang : ang + 1080 + Math.random() * 30 - 15) + 'deg'); $('.compass').classList.add('spun');
  try { const d = await getJSON(`https://router.project-osrm.org/route/v1/driving/${HOME.lng},${HOME.lat};${p.lng},${p.lat}?overview=false`, {}, 10000); if (d.routes && d.routes[0]) { p.drive = d.routes[0].duration; p.mi = mi(d.routes[0].distance); } } catch(e){ p.est = estSec(p.mi); }
  await sleep(RM ? 0 : 900);
  const dir = ['north','northeast','east','southeast','south','southwest','west','northwest'][Math.round(((ang + 360) % 360) / 45) % 8];
  out.innerHTML = `<p class="mono surp-k">The needle says: head ${dir}, ${p.drive ? fhr(p.drive) : 'about ' + fhr(p.est)} from home</p><ol class="cards one">${card(p)}</ol><div class="surp-acts"><button class="btn sign" data-s="plan">Plan a day around it ▸</button><button class="btn ghost" data-s="again">Spin again</button></div>`;
  $('[data-s=again]', out).onclick = () => $('[data-s=spin]').click();
  $('[data-s=plan]', out).onclick = () => { $('#tb-q').value = ''; setArea({name: p.name, short: p.name.replace(/ State Park| Park/g, ''), lat: +p.lat, lng: +p.lng}, true); pR.value = 20; $('[data-p=rlabel]').textContent = '20 miles'; document.getElementById('plan').scrollIntoView({behavior: RM ? 'auto' : 'smooth'}); setTimeout(generate, 400); };
};

/* ---------- seasonal ---------- */
function seasonNow(){ const m = new Date().getMonth(); return m <= 1 || m === 11 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'fall'; }
const SEASON_COPY = {winter: ['Winter picks', 'Cool, dry days are the best of the year for trails, and manatees head up the warm spring runs. The springs stay about 72° all year.'],
  spring: ['Spring picks', 'Wildflowers on the prairie, birds on the move, and the water is warming up for paddling.'],
  summer: ['Summer picks', 'Beat the heat in the springs. Get on the water early and save the afternoon for a cool museum or ice cream.'],
  fall: ['Fall picks', 'Cooler mornings bring the trails back. Great paddling weather, and the bats are still flying at sunset.']};
function renderSeason(){
  const s = seasonNow(); $('[data-season=title]').textContent = SEASON_COPY[s][0] + ' around High Springs'; $('[data-season=sub]').textContent = SEASON_COPY[s][1];
  const list = CURATED.filter(p => p.season && p.season.includes(s)).map(p => Object.assign({}, p, {mi: hav(HOME, p), est: estSec(hav(HOME, p))}));
  $('[data-season=list]').innerHTML = list.slice(0, 8).map(p => card(p, {compact: true})).join('');
}

/* ---------- nearby parks (passport) + rides ---------- */
async function renderNearby(){
  const el = $('[data-e=nearby]');
  try {
    const [parks, visits] = await Promise.all([DC.data.parks(), DC.data.visits()]); const stamped = new Set(visits.map(v => v.park_id));
    const near = parks.map(p => Object.assign({d: hav(area, p)}, p)).filter(p => p.lat != null && p.d <= Math.max(exRadius * 3, 150)).sort((a, b) => a.d - b.d).slice(0, 6);
    const rides = await ridesHref();
    if (!near.length && !rides){ el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `<div class="sec-h row"><div><p class="kicker mono">Passport check</p><h3>Parks from Dale's roadmap near ${esc(area.short || area.name)}</h3></div><div class="ctas">${rides ? `<a class="btn ghost sm" href="${esc(rides)}">Motorcycle rides near here ▸</a>` : ''}<a class="btn ghost sm" href="${esc(tripsHref())}">Open the trip planner ▸</a></div></div>
<ul class="near-parks">${near.map(p => `<li><a href="park.html?p=${esc(p.code)}"><span class="np-stamp">${DC.stamp(p, stamped.has(p.id) ? (visits.find(v => v.park_id === p.id) || {}).visited_on : null)}</span><b>${esc(p.name)}</b><span class="mono small">${Math.round(p.d)} mi · ${stamped.has(p.id) ? 'Stamped' : 'Not yet'}</span></a>${navHas(/^trips\.html/) ? `<a class="np-add" href="${esc(tripsHref(p.code))}">+ Add to a park trip</a>` : ''}</li>`).join('')}</ul>`;
  } catch(e){ el.hidden = true; }
}
// Other tabs on the site (trip planner, motorcycle rides) are discovered from the site's own nav, so nothing 404s.
const navHas = re => [...document.querySelectorAll('.nav a, .mnav a, .foot-nav a')].map(a => a.getAttribute('href')).find(h => h && re.test(h));
const tripsHref = code => navHas(/^trips\.html/) ? 'trips.html' + (code ? '?add=' + encodeURIComponent(code) : '') : 'parks.html';
async function ridesHref(){ const r = navHas(/^(rides|moto|motorcycle)[\w-]*\.html/); return r ? `${r.split('?')[0]}?near=${area.lat.toFixed(4)},${area.lng.toFixed(4)}&place=${encodeURIComponent(area.name)}` : null; }

/* ---------- field guide hero (curated photos) ---------- */
function guide(){
  const picks = CURATED.filter(p => p.img).slice(0, 12); if (!picks.length) return;
  const stack = $('.tb-guide-stack'), nm = $('[data-tb=gname]'), no = $('[data-tb=gno]'), cr = $('[data-tb=gcredit]');
  stack.innerHTML = picks.map((p, i) => `<img src="${esc(p.img.src)}" alt="${esc(p.name)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async" referrerpolicy="no-referrer" class="${i ? '' : 'on'}">`).join('');
  let i = 0, t; const imgs = $$('img', stack);
  const show = n => { i = (n + picks.length) % picks.length; imgs.forEach((im, k) => { im.classList.toggle('on', k === i); if (Math.abs(k - i) <= 1) im.loading = 'eager'; }); const p = picks[i];
    nm.textContent = p.name; no.textContent = 'No. ' + String(i + 1).padStart(2, '0') + ' · ' + (p.mi != null ? Math.round(p.mi) : Math.round(hav(HOME, p))) + ' mi';
    cr.innerHTML = `Photo: <a href="${esc(p.img.page || '#')}" target="_blank" rel="noopener">${esc(p.img.by)}</a>${p.img.lic ? ' · ' + esc(p.img.lic) : ''} · Wikimedia Commons`; };
  show(0);
  $('[data-g=prev]').onclick = () => { show(i - 1); restart(); }; $('[data-g=next]').onclick = () => { show(i + 1); restart(); };
  const fig = $('.tb-guide'); let paused = false; fig.addEventListener('mouseenter', () => paused = true); fig.addEventListener('mouseleave', () => paused = false); fig.addEventListener('focusin', () => paused = true); fig.addEventListener('focusout', () => paused = false);
  function restart(){ clearInterval(t); if (!RM) t = setInterval(() => { if (!paused && !document.hidden) show(i + 1); }, 5200); }
  restart();
}

/* ---------- boot ---------- */
window.TB = {pool: () => pool, status: () => Object.assign({}, status), area: () => area, wikivoyage};
moodChips(); showArea(); guide(); renderSeason(); initMap();
weather(area);
loadLists().then(() => { renderExplore(); renderSeason(); });
const shared = Q.get('plan') && readShared(Q.get('plan'));
if (shared){ plan = shared; area = {name: shared.area, short: shared.area.split(',')[0], lat: shared.lat, lng: shared.lng}; showArea(); renderPlan(true); weather(area); }
loadArea(area, exRadius);
})();
