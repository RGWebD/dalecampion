/* Ranger station: Dale's private dashboard (Supabase Auth + RLS; owner-only writes) */
(async function(){
'use strict';
const {$, $$, esc, url, fdate, toast, modal, C} = DC;
const sb = supabase.createClient(C.url, C.anon, {auth: {persistSession: true, autoRefreshToken: true}});
const root = $('#dash');
const S = {photos: [], albums: [], ap: [], parks: [], visits: [], site: {}, admins: [], tab: 'upload', sel: new Set(), preset: {}};
const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'trip';
const must = r => { if (r.error) throw r.error; return r.data; };

/* ---------- auth ---------- */
async function start(){
  const {data: {session}} = await sb.auth.getSession();
  if (!session) return loginView();
  const ok = must(await sb.rpc('is_admin'));
  if (!ok){ root.innerHTML = `<div class="wrap dlogin"><div class="dcard"><p class="kicker mono">Ranger station</p><h1>Not on the roster</h1><p class="sub">You're signed in as ${esc(session.user.email)}, but this account isn't allowed to edit the site.</p><button class="btn ghost" data-out>Sign out</button></div></div>`; $('[data-out]').onclick = out; return; }
  S.user = session.user; await loadAll();
  const q = new URLSearchParams(location.search);
  if (TABS.some(t => t[0] === q.get('tab'))) S.tab = q.get('tab');
  if (q.get('album') && S.albums.some(a => a.id === q.get('album'))){ S.tab = 'upload'; S.preset = {albumId: q.get('album'), parkId: 'auto'}; }
  if (q.toString()) history.replaceState(null, '', location.pathname);
  shell();
}
function loginView(msg){
  root.innerHTML = `<div class="wrap dlogin"><div class="dcard"><div class="dl-sign" aria-hidden="true"><b>RANGER STATION</b><span class="mono">Authorized personnel only</span></div>
<h1>Sign in, Dale</h1><p class="sub">This is where photos get uploaded, sorted into trips and stamped onto the parks map. Visitors never see it.</p>
<form class="dform" data-login><label>Email<input type="email" name="email" autocomplete="username" required></label><label>Password<input type="password" name="password" autocomplete="current-password" required></label>
<button class="btn sign" type="submit">Sign in ▸</button><p class="derr" role="alert">${esc(msg || '')}</p></form>
</div></div>`;
  $('[data-login]').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target); const b = $('button', e.target); b.disabled = true; b.textContent = 'Checking the permit…';
    const {error} = await sb.auth.signInWithPassword({email: f.get('email').trim(), password: f.get('password')});
    if (error){ loginView(error.message === 'Invalid login credentials' ? 'That email and password did not match.' : error.message); return; }
    start();
  };
}
async function out(){ await sb.auth.signOut(); location.reload(); }

/* ---------- data ---------- */
async function loadAll(){
  const [ph, al, ap, pk, vs, st, ad] = await Promise.all([
    sb.from('photos').select('*').order('taken_at', {ascending: false, nullsFirst: false}).order('created_at', {ascending: false}).range(0, 9999),
    sb.from('albums').select('*').order('start_date', {ascending: false, nullsFirst: false}),
    sb.from('album_photos').select('*').order('position').range(0, 49999),
    sb.from('parks').select('*').order('name'),
    sb.from('park_visits').select('*').order('visited_on'),
    sb.from('site').select('*').eq('id', 1).single(),
    sb.from('admin_emails').select('*')]);
  const tr = await sb.from('trips').select('*').order('start_date', {ascending: true, nullsFirst: false}); S.trips = tr.data || [];
  const [sc, po] = await Promise.all([sb.from('sections').select('*').order('sort'), sb.from('posts').select('*').order('posted_on', {ascending: false})]);
  S.sections = sc.data || []; S.posts = po.data || [];
  S.photos = must(ph); S.albums = must(al); S.ap = must(ap); S.parks = must(pk); S.visits = must(vs); S.site = must(st); S.admins = must(ad);
}
const P = id => S.photos.find(p => p.id === id);
const albumPhotos = aid => S.ap.filter(x => x.album_id === aid).sort((a, b) => a.position - b.position).map(x => P(x.photo_id)).filter(Boolean);
const photoAlbums = pid => S.ap.filter(x => x.photo_id === pid).map(x => S.albums.find(a => a.id === x.album_id)).filter(Boolean);

/* ---------- shell ---------- */
const TABS = [['upload', 'Pack it in', 'Photos & clips'], ['library', 'Library', 'All photos'], ['albums', 'Albums', 'Trips'], ['journal', 'Journal', 'Blog posts'], ['sections', 'Sections', 'Three parts'], ['parks', 'Parks', 'Passport'], ['trips', 'Trips', 'Planner'], ['settings', 'Settings', 'Site']];
function shell(){
  root.innerHTML = `<div class="dtop"><div class="wrap dtop-in"><div><p class="kicker mono">Ranger station · ${esc(S.user.email)}</p><h1>Hi, ${esc((S.site.title || 'Dale').split(' ')[0])}.</h1></div><div class="dtop-acts"><a class="btn ghost sm" href="index.html" target="_blank" rel="noopener">View the site ↗</a><button class="btn ghost sm" data-out>Sign out</button></div></div>
<div class="wrap"><div class="dtabs" role="tablist" aria-label="Dashboard sections">${TABS.map(([k, n, s]) => `<button role="tab" class="dtab" data-tab="${k}" aria-selected="${S.tab === k}"><b>${n}</b><small>${s}</small></button>`).join('')}</div></div></div><div class="wrap dbody" id="dbody" role="tabpanel"></div>`;
  $('[data-out]').onclick = out;
  $$('.dtab').forEach(b => b.onclick = () => tab(b.dataset.tab));
  tab(S.tab);
}
function tab(k){ S.tab = k; $$('.dtab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === k))); ({upload: uploadTab, library: libraryTab, albums: albumsTab, parks: parksTab, trips: tripsTab, settings: settingsTab, journal: (window.DCX || {}).journalTab, sections: (window.DCX || {}).sectionsTab})[k]($('#dbody')); }
const opt = (v, n, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(n)}</option>`;
const parkOpts = (sel, {auto} = {}) => (auto ? opt('auto', 'Match from GPS automatically', sel === 'auto') : '') + opt('', 'No park', !sel) + ['national', 'state', 'other'].map(k => { const ps = S.parks.filter(p => p.kind === k); return ps.length ? `<optgroup label="${k === 'national' ? 'National parks' : k === 'state' ? 'State parks' : 'Other places'}">${ps.map(p => opt(p.id, p.name, p.id === sel)).join('')}</optgroup>` : ''; }).join('');
const albumOpts = (sel, {none = 'No album', create} = {}) => opt('', none, !sel) + (create ? opt('__new', '+ New album…', sel === '__new') : '') + S.albums.map(a => opt(a.id, a.title + (a.visibility !== 'public' ? ` (${a.visibility})` : ''), a.id === sel)).join('');

/* ---------- geo ---------- */
function km(a, b, c, d){ const R = 6371, r = x => x * Math.PI / 180; const dl = r(c - a), dg = r(d - b); const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
function nearestPark(lat, lng){ let best = null, bd = 1e9; S.parks.forEach(p => { const d = km(lat, lng, p.lat, p.lng); const lim = p.kind === 'national' ? 80 : 20; if (d < lim && d < bd){ bd = d; best = p; } }); return best; }

/* ---------- image pipeline ---------- */
let heicLoad;
function loadHeic(){ return heicLoad || (heicLoad = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'assets/vendor/heic2any.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); })); }
async function decode(file){
  try { return await createImageBitmap(file, {imageOrientation: 'from-image'}); }
  catch(e){
    if (/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)){ await loadHeic(); const j = await heic2any({blob: file, toType: 'image/jpeg', quality: .92}); return await createImageBitmap(Array.isArray(j) ? j[0] : j); }
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('This file type cannot be read by the browser')); i.src = URL.createObjectURL(file); });
    return img;
  }
}
function toBlob(cv, type, q){ return new Promise(r => cv.toBlob(r, type, q)); }
async function resize(bmp, max, q){
  const w = bmp.width, h = bmp.height, s = Math.min(1, max / Math.max(w, h));
  const cv = document.createElement('canvas'); cv.width = Math.round(w * s); cv.height = Math.round(h * s);
  const ctx = cv.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
  let b = await toBlob(cv, 'image/webp', q);
  if (!b || b.type !== 'image/webp') b = await toBlob(cv, 'image/jpeg', q + .04);
  return {blob: b, w: cv.width, h: cv.height, cv};
}
function dominant(cv){ const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(cv, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); }
async function token(){ const {data: {session}} = await sb.auth.getSession(); return session.access_token; }
function put(bucket, path, blob, onp){
  return new Promise(async (res, rej) => {
    const x = new XMLHttpRequest(); x.open('POST', `${C.url}/storage/v1/object/${bucket}/${path}`);
    x.setRequestHeader('Authorization', 'Bearer ' + await token()); x.setRequestHeader('apikey', C.anon);
    x.setRequestHeader('Content-Type', blob.type || 'application/octet-stream'); x.setRequestHeader('cache-control', 'max-age=31536000'); x.setRequestHeader('x-upsert', 'true');
    x.upload.onprogress = e => e.lengthComputable && onp && onp(e.loaded);
    x.onload = () => x.status < 300 ? res() : rej(new Error('Upload failed (' + x.status + '): ' + x.responseText.slice(0, 120)));
    x.onerror = () => rej(new Error('Network error while uploading')); x.send(blob);
  });
}
async function processFile(file, defaults, report){
  report('Reading the camera notes…', 0);
  let ex = null; try { ex = await exifr.parse(file, {tiff: true, exif: true, gps: true, ifd0: true, xmp: false, icc: false, iptc: false}); } catch(e){}
  report('Developing…', .04);
  const bmp = await decode(file);
  const d = await resize(bmp, 2048, .82), t = await resize(bmp, 720, .78);
  const dom = dominant(t.cv); bmp.close && bmp.close();
  const id = crypto.randomUUID(), base = `u/${id}/`;
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const dExt = d.blob.type === 'image/webp' ? 'webp' : 'jpg';
  const keep = defaults.keepOriginals;
  const total = d.blob.size + t.blob.size + (keep ? file.size : 0); let doneB = 0;
  const step = n => l => report('Uploading…', .1 + .88 * (doneB + l) / total);
  await put('media', base + 'thumb.' + dExt, t.blob, step()); doneB += t.blob.size;
  report('Uploading…', .1 + .88 * doneB / total, URL.createObjectURL(t.blob));
  await put('media', base + 'display.' + dExt, d.blob, step()); doneB += d.blob.size;
  if (keep){ await put('originals', base + 'original.' + ext, file, step()); doneB += file.size; }
  const taken = ex && (ex.DateTimeOriginal || ex.CreateDate || ex.ModifyDate);
  const lat = ex && typeof ex.latitude === 'number' && isFinite(ex.latitude) ? ex.latitude : null, lng = ex && typeof ex.longitude === 'number' && isFinite(ex.longitude) ? ex.longitude : null;
  let park_id = defaults.park === 'auto' ? (lat != null ? (nearestPark(lat, lng) || {}).id || null : null) : (defaults.park || null);
  const cam = ex ? [ex.Make, ex.Model].filter(Boolean).join(' ').replace(/^(\w+) \1/i, '$1').trim() : '';
  const row = {id, path_display: base + 'display.' + dExt, path_thumb: base + 'thumb.' + dExt, path_original: keep ? base + 'original.' + ext : null, width: d.w, height: d.h,
    bytes_total: total, taken_at: taken instanceof Date && !isNaN(taken) ? taken.toISOString() : (file.lastModified ? new Date(file.lastModified).toISOString() : null),
    lat, lng, gps_lat: lat, gps_lng: lng, camera: cam || null, tags: defaults.tags, state: defaults.state || null, park_id, dominant: dom, section_id: defaults.sectionId || null, title: defaults.titleFromName ? file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') : null};
  const ins = must(await sb.from('photos').insert(row).select('*').single());
  S.photos.unshift(ins);
  if (defaults.albumId){
    const pos = Math.max(-1, ...S.ap.filter(x => x.album_id === defaults.albumId).map(x => x.position)) + 1;
    must(await sb.from('album_photos').insert({album_id: defaults.albumId, photo_id: id, position: pos}));
    S.ap.push({album_id: defaults.albumId, photo_id: id, position: pos});
    const a = S.albums.find(x => x.id === defaults.albumId);
    if (a && !a.cover_photo_id){ a.cover_photo_id = id; await sb.from('albums').update({cover_photo_id: id}).eq('id', a.id); }
  }
  if (park_id && defaults.autoStamp && !S.visits.some(v => v.park_id === park_id)){
    const v = must(await sb.from('park_visits').insert({park_id, visited_on: (row.taken_at || new Date().toISOString()).slice(0, 10)}).select('*').single());
    S.visits.push(v); report('Stamped ' + (S.parks.find(p => p.id === park_id) || {}).name, 1);
  }
  return ins;
}

/* ---------- Upload tab ---------- */
function uploadTab(el){
  const pre = S.preset; S.preset = {};
  el.innerHTML = `<div class="dgrid2"><section class="dcard">
<p class="kicker mono">Step 1 · Where are these going?</p><h2>Pack it in</h2><p class="sub">Pick the section, trip and park first (optional), then drop in as many photos or short video clips as you like. Dates, GPS and camera fill in by themselves.</p>
<div class="dform">
<label>Section<select data-u="section"></select></label>
<label>Album<select data-u="album">${albumOpts(pre.albumId || '', {none: 'No album (just the library)', create: true})}</select></label>
<label data-u="newwrap" hidden>New album name<input type="text" data-u="newname" placeholder="e.g. Glacier, July 2026"></label>
<label>Park<select data-u="park">${parkOpts(pre.parkId || 'auto', {auto: true})}</select></label>
<label class="ck"><input type="checkbox" data-u="stamp" checked> Stamp the park if it isn't stamped yet (uses the photo's date)</label>
<details class="dmore"${innerWidth > 900 ? ' open' : ''}><summary>Tags, state &amp; originals</summary>
<label>Tags for this batch <small>comma separated: mountains, wildlife, people…</small><input type="text" data-u="tags" placeholder="mountains, wildlife"></label>
<label>State <small>optional, like WA or OR</small><input type="text" data-u="state" maxlength="20"></label>
<label class="ck"><input type="checkbox" data-u="keep" ${S.site.keep_originals !== false ? 'checked' : ''}> Keep the full-size original too (uses more storage)</label></details>
</div></section>
<section class="dcard"><p class="kicker mono">Step 2 · Add the photos &amp; clips</p>
<label class="drop" data-drop tabindex="0"><input type="file" multiple accept="image/*,.heic,.heif,video/*,.mov,.mp4,.m4v" data-u="files" class="sr"><span class="drop-ic" aria-hidden="true">⛰</span><b>Drop photos or video clips here</b><span>or tap to choose from your phone or computer</span><span class="mono small">Photos: JPEG, PNG, WebP, HEIC · Clips: MP4, MOV (short, up to 90 seconds)</span></label>
<div class="drop-alt"><label class="btn ghost sm"><input type="file" webkitdirectory multiple data-u="folder" class="sr">Add a whole folder</label></div>
<div class="uq-head" hidden><div class="pbar"><i></i></div><p class="mono" data-u="sum"></p><button class="btn ghost sm" data-u="retry" hidden>Retry failed</button></div>
<ol class="uq" data-u="queue"></ol></section></div>`;
  const g = k => $(`[data-u=${k}]`, el);
  g('section').innerHTML = opt('', 'No section (use the album\'s section)') + S.sections.map(x => opt(x.id, x.title, x.id === pre.sectionId)).join('');
  g('album').onchange = () => g('newwrap').hidden = g('album').value !== '__new';
  const drop = $('[data-drop]', el);
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => add([...e.dataTransfer.files]));
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); g('files').click(); } });
  g('files').onchange = e => { add([...e.target.files]); e.target.value = ''; };
  g('folder').onchange = e => { add([...e.target.files]); e.target.value = ''; };
  const q = []; let running = 0, defaults = null;
  function defs(){ return defaults || (defaults = makeDefs().catch(e => { defaults = null; throw e; })); }
  async function makeDefs(){
    let albumId = g('album').value;
    if (albumId === '__new'){
      const title = g('newname').value.trim() || 'New trip ' + new Date().toLocaleDateString();
      let slug = slugify(title); if (S.albums.some(a => a.slug === slug)) slug += '-' + Math.random().toString(36).slice(2, 6);
      const secId = g('section').value || null; const sec = S.sections.find(x => x.id === secId);
      const a = must(await sb.from('albums').insert(Object.assign({title, slug, visibility: sec ? sec.default_album_visibility : 'public'}, secId ? {section_id: secId} : {})).select('*').single()); S.albums.unshift(a); albumId = a.id;
      g('album').innerHTML = albumOpts(albumId, {none: 'No album (just the library)', create: true}); g('newwrap').hidden = true;
    }
    return {sectionId: g('section').value || null, albumId: albumId || null, park: g('park').value, autoStamp: g('stamp').checked, keepOriginals: g('keep').checked,
      tags: g('tags').value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean), state: g('state').value.trim().toUpperCase()};
  }
  ['section', 'album', 'park', 'stamp', 'keep', 'tags', 'state', 'newname'].forEach(k => g(k).addEventListener('change', () => defaults = null));
  function add(files){
    files = files.filter(f => /^(image|video)\//.test(f.type) || /\.(hei[cf]|jpe?g|png|webp|tiff?|avif|mov|mp4|m4v|webm)$/i.test(f.name));
    if (!files.length){ toast('Those files are not photos or videos.'); return; }
    $('.uq-head', el).hidden = false;
    files.forEach(f => { const li = document.createElement('li'); li.innerHTML = `<span class="uq-th"></span><span class="uq-n">${esc(f.name)}</span><span class="uq-s mono">Waiting at the trailhead</span><span class="uq-b"><i></i></span>`; g('queue').appendChild(li); q.push({f, li, st: 'wait', p: 0}); });
    pump(); sum();
  }
  function sum(){
    const done = q.filter(x => x.st === 'done').length, bad = q.filter(x => x.st === 'fail').length, prog = q.reduce((s, x) => s + (x.st === 'done' ? 1 : x.p || 0), 0) / Math.max(1, q.length);
    $('.uq-head .pbar', el).style.setProperty('--pp', (prog * 100).toFixed(1) + '%');
    g('sum').textContent = `${done} of ${q.length} packed${bad ? ` · ${bad} failed` : ''}${done + bad === q.length ? ' · all done' : ''}`;
    g('retry').hidden = !bad;
    if (done + bad === q.length && done){ DC.toast(`${done} item${done > 1 ? 's' : ''} added.`); if (defaults) defaults.then(d => d.albumId && fillAlbum(d.albumId)).catch(() => {}); }
  }
  g('retry').onclick = () => { q.forEach(x => { if (x.st === 'fail'){ x.st = 'wait'; x.li.classList.remove('fail'); } }); pump(); sum(); };
  async function pump(){
    while (running < 3){
      const job = q.find(x => x.st === 'wait'); if (!job) return;
      job.st = 'run'; running++;
      (async () => {
        const s = $('.uq-s', job.li), b = $('.uq-b i', job.li);
        try {
          const d = await defs();
          const isV = window.DCV && DCV.isVideoFile(job.f);
          await (isV ? DCV.processVideo : processFile)(job.f, d, (msg, p, th) => { s.textContent = msg; job.p = p; b.style.width = (p * 100) + '%'; if (th) $('.uq-th', job.li).innerHTML = `<img src="${th}" alt="">`; sum(); });
          job.st = 'done'; job.li.classList.add('ok'); s.textContent = 'Packed ✓'; b.style.width = '100%';
        } catch(e){ console.error(e); job.st = 'fail'; job.li.classList.add('fail'); s.textContent = 'Failed: ' + (e.message || e); }
        running--; sum(); pump();
      })();
    }
  }
}

/* after a batch: give a new album its dates and park from the photos */
async function fillAlbum(aid){
  const a = S.albums.find(x => x.id === aid); if (!a) return; const ps = albumPhotos(aid); const up = {};
  const ds = ps.map(p => p.taken_at).filter(Boolean).sort();
  if (!a.start_date && ds.length){ up.start_date = ds[0].slice(0, 10); up.end_date = ds[ds.length - 1].slice(0, 10); }
  const pk = [...new Set(ps.map(p => p.park_id).filter(Boolean))];
  if (!a.park_id && pk.length === 1) up.park_id = pk[0];
  if (Object.keys(up).length){ const r = await sb.from('albums').update(up).eq('id', aid); if (!r.error) Object.assign(a, up); }
  makeOg(a).catch(() => {});
}

/* ---------- photo picker ---------- */
function picker({title = 'Pick photos', max = 0, exclude = new Set(), onPick}){
  const list = S.photos.filter(p => !exclude.has(p.id)); const sel = new Set();
  const m = modal(`<h2>${esc(title)}</h2><p class="sub">${list.length} photos in the library${max ? ` · pick up to ${max}` : ''}</p><input type="search" data-pk="q" placeholder="Search…" style="width:100%;margin:12px 0"><div class="pgrid" data-pk="grid"></div><div class="dbar"><button class="btn sign" data-pk="go" disabled>Add selected</button></div>`, {label: title});
  const gr = $('[data-pk=grid]', m.el);
  function draw(q = ''){ gr.innerHTML = list.filter(p => !q || [p.title, p.caption, p.place, (p.tags || []).join(' ')].join(' ').toLowerCase().includes(q)).slice(0, 400).map(p => `<button class="pk${sel.has(p.id) ? ' on' : ''}" data-id="${p.id}" aria-pressed="${sel.has(p.id)}"><img src="${url(p.path_thumb)}" alt="${esc(p.title || 'Photo')}" loading="lazy"></button>`).join(''); }
  draw(); $('[data-pk=q]', m.el).oninput = e => draw(e.target.value.toLowerCase());
  gr.onclick = e => { const b = e.target.closest('.pk'); if (!b) return; const id = b.dataset.id; if (sel.has(id)) sel.delete(id); else { if (max && sel.size >= max) return toast(`Up to ${max}.`); sel.add(id); } b.classList.toggle('on', sel.has(id)); b.setAttribute('aria-pressed', String(sel.has(id))); const go = $('[data-pk=go]', m.el); go.disabled = !sel.size; go.textContent = sel.size ? `Add ${sel.size} photo${sel.size > 1 ? 's' : ''}` : 'Add selected'; };
  $('[data-pk=go]', m.el).onclick = async () => { await onPick([...sel]); m.close(); };
}

/* ---------- Library tab ---------- */
function libraryTab(el){
  el.innerHTML = `<section class="dcard"><div class="lib-top"><div><p class="kicker mono">Library</p><h2>${S.photos.length} photos</h2></div>
<div class="lib-f"><input type="search" data-l="q" placeholder="Search titles, captions, tags…"><select data-l="f">${opt('all', 'Everything')}${opt('unsorted', 'Not in an album')}${opt('noloc', 'No location')}${opt('fav', 'Favorites')}${opt('hidden', 'Hidden')}${opt('clips', 'Video clips only') + opt('sample', 'Sample photos')}</select><button class="btn ghost sm" data-l="selall">Select shown</button></div></div>
<div class="bulk" data-l="bulk" hidden><b data-l="n"></b><select data-l="alb">${albumOpts('', {none: 'Add to album…'})}</select><select data-l="park">${parkOpts('').replace('No park', 'Set park…')}</select><input type="text" data-l="tags" placeholder="Add tags, comma separated"><button class="btn ghost sm" data-l="apply">Apply</button><button class="btn ghost sm" data-l="fav">★ Favorite</button><button class="btn ghost sm" data-l="hide">Hide / show</button><button class="btn ghost sm danger" data-l="del">Delete</button><button class="btn ghost sm" data-l="clear">Clear</button></div>
<div class="lgrid" data-l="grid"></div></section>`;
  const g = k => $(`[data-l=${k}]`, el); let shown = [];
  function draw(){
    const q = g('q').value.toLowerCase(), f = g('f').value;
    shown = S.photos.filter(p => (!q || [p.title, p.caption, p.story, p.place, (p.tags || []).join(' ')].join(' ').toLowerCase().includes(q))
      && (f === 'all' || (f === 'unsorted' && !S.ap.some(x => x.photo_id === p.id)) || (f === 'noloc' && p.lat == null) || (f === 'fav' && p.favorite) || (f === 'hidden' && p.hidden) || (f === 'sample' && p.is_sample) || (f === 'clips' && p.media_kind === 'video')));
    g('grid').innerHTML = shown.slice(0, 600).map(p => `<div class="lt${S.sel.has(p.id) ? ' on' : ''}${p.hidden ? ' hid' : ''}" data-id="${p.id}"><button class="lt-img" data-edit aria-label="Edit ${esc(p.title || 'photo')}"><img src="${url(p.path_thumb)}" alt="" loading="lazy"></button><label class="lt-ck"><input type="checkbox" ${S.sel.has(p.id) ? 'checked' : ''} aria-label="Select"></label><span class="lt-t">${p.favorite ? '★ ' : ''}${esc(p.title || 'Untitled')}${p.hidden ? ' · hidden' : ''}${p.is_sample ? ' · sample' : ''}</span></div>`).join('') || '<p class="sub">Nothing here.</p>';
    bulk();
  }
  function bulk(){ g('bulk').hidden = !S.sel.size; g('n').textContent = `${S.sel.size} selected`; }
  g('q').oninput = draw; g('f').onchange = draw;
  g('selall').onclick = () => { shown.forEach(p => S.sel.add(p.id)); draw(); };
  g('clear').onclick = () => { S.sel.clear(); draw(); };
  g('grid').onclick = e => { const t = e.target.closest('.lt'); if (!t) return; if (e.target.closest('[data-edit]')) return editPhoto(t.dataset.id, draw); };
  g('grid').onchange = e => { const t = e.target.closest('.lt'); if (!t) return; if (e.target.checked) S.sel.add(t.dataset.id); else S.sel.delete(t.dataset.id); t.classList.toggle('on', e.target.checked); bulk(); };
  g('apply').onclick = async () => {
    const ids = [...S.sel], aid = g('alb').value, pk = g('park').value, tags = g('tags').value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    if (aid) await addToAlbum(aid, ids);
    if (pk){ must(await sb.from('photos').update({park_id: pk}).in('id', ids)); ids.forEach(id => P(id).park_id = pk); }
    if (tags.length) for (const id of ids){ const p = P(id); const t = [...new Set([...(p.tags || []), ...tags])]; must(await sb.from('photos').update({tags: t}).eq('id', id)); p.tags = t; }
    toast('Updated ' + ids.length + ' photos.'); draw();
  };
  g('fav').onclick = async () => { const ids = [...S.sel], v = !ids.every(id => P(id).favorite); must(await sb.from('photos').update({favorite: v}).in('id', ids)); ids.forEach(id => P(id).favorite = v); draw(); };
  g('hide').onclick = async () => { const ids = [...S.sel], v = !ids.every(id => P(id).hidden); must(await sb.from('photos').update({hidden: v}).in('id', ids)); ids.forEach(id => P(id).hidden = v); toast(v ? 'Hidden from visitors.' : 'Visible again.'); draw(); };
  g('del').onclick = async () => { const ids = [...S.sel]; if (!confirm(`Delete ${ids.length} photo${ids.length > 1 ? 's' : ''} for good? This can't be undone.`)) return; await deletePhotos(ids); S.sel.clear(); toast('Deleted.'); draw(); };
  draw();
}
async function addToAlbum(aid, ids){
  const have = new Set(S.ap.filter(x => x.album_id === aid).map(x => x.photo_id)); let pos = Math.max(-1, ...S.ap.filter(x => x.album_id === aid).map(x => x.position)) + 1;
  const rows = ids.filter(id => !have.has(id)).map(id => ({album_id: aid, photo_id: id, position: pos++}));
  if (rows.length){ must(await sb.from('album_photos').insert(rows)); S.ap.push(...rows); }
  const a = S.albums.find(x => x.id === aid); if (a && !a.cover_photo_id && ids[0]){ a.cover_photo_id = ids[0]; await sb.from('albums').update({cover_photo_id: ids[0]}).eq('id', aid); }
}
async function deletePhotos(ids){
  const ps = ids.map(P).filter(Boolean);
  const media = ps.flatMap(p => [p.path_display, p.path_thumb, p.path_video]).filter(Boolean), orig = ps.map(p => p.path_original).filter(Boolean);
  must(await sb.from('photos').delete().in('id', ids));
  if (media.length) await sb.storage.from('media').remove(media);
  if (orig.length) await sb.storage.from('originals').remove(orig);
  S.photos = S.photos.filter(p => !ids.includes(p.id)); S.ap = S.ap.filter(x => !ids.includes(x.photo_id));
  S.albums.forEach(a => { if (ids.includes(a.cover_photo_id)) a.cover_photo_id = null; });
}
function localDT(iso){ if (!iso) return ''; const d = new Date(iso); const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; }
function editPhoto(id, after){
  const p = P(id); const ins = photoAlbums(id).map(a => a.id);
  const m = modal(`<div class="edit"><div class="edit-img">${DC.isVid(p) ? `<video controls playsinline preload="metadata" poster="${url(p.path_display || p.path_thumb)}" src="${url(p.path_video)}" style="width:100%;max-height:70vh;background:#000"></video>` : `<img src="${url(p.path_display)}" alt="">`}</div><form class="dform" data-e>
<label>Title<input type="text" name="title" value="${esc(p.title || '')}" placeholder="What is this?"></label>
<label>Caption <small>one line under the photo</small><input type="text" name="caption" value="${esc(p.caption || '')}"></label>
<label>Story <small>the longer note, shown in the Field notes layout</small><textarea name="story" rows="4">${esc(p.story || '')}</textarea></label>
<div class="row2"><label>Date taken<input type="datetime-local" name="taken_at" value="${localDT(p.taken_at)}"></label><label>Place<input type="text" name="place" value="${esc(p.place || '')}" placeholder="e.g. Skyline Trail"></label></div>
<div class="row2"><label>State<input type="text" name="state" value="${esc(p.state || '')}" maxlength="20"></label><label>Park<select name="park_id">${parkOpts(p.park_id || '')}</select></label></div>
<label>Tags <small>comma separated</small><input type="text" name="tags" value="${esc((p.tags || []).join(', '))}"></label>
<div class="row2"><label>Latitude<input type="number" step="any" name="lat" value="${p.lat ?? ''}"></label><label>Longitude<input type="number" step="any" name="lng" value="${p.lng ?? ''}"></label></div>
<label class="ck"><input type="checkbox" name="hide_location" ${p.hide_location ? 'checked' : ''}> Hide the exact location from visitors</label>
<label class="ck"><input type="checkbox" name="favorite" ${p.favorite ? 'checked' : ''}> ★ Favorite</label>
<label class="ck"><input type="checkbox" name="hidden" ${p.hidden ? 'checked' : ''}> Hide this photo from visitors</label>
<label>Section <small>shows it on that section's page, even without an album</small><select name="section_id">${opt('', 'No section (use its albums)', !p.section_id)}${(S.sections || []).map(x => opt(x.id, x.title, x.id === p.section_id)).join('')}</select></label>
<fieldset><legend>Albums</legend>${S.albums.map(a => `<label class="ck"><input type="checkbox" name="alb" value="${a.id}" ${ins.includes(a.id) ? 'checked' : ''}> ${esc(a.title)} ${ins.includes(a.id) ? `<button type="button" class="linkbtn" data-cover="${a.id}">${a.cover_photo_id === id ? '(cover)' : 'make cover'}</button>` : ''}</label>`).join('') || '<p class="sub">No albums yet.</p>'}</fieldset>
<div class="dbar"><button class="btn sign" type="submit">Save</button>${p.path_original ? '<button type="button" class="btn ghost sm" data-orig>Download original</button>' : ''}<button type="button" class="btn ghost sm danger" data-del>Delete photo</button></div>
${p.credit ? `<p class="sub small">Credit: ${esc(p.credit)}</p>` : ''}${p.camera ? `<p class="sub small mono">${esc(p.camera)}</p>` : ''}</form></div>`, {label: 'Edit photo'});
  const f = $('[data-e]', m.el);
  f.onsubmit = async e => {
    e.preventDefault(); const fd = new FormData(f);
    const lat = fd.get('lat') === '' ? null : +fd.get('lat'), lng = fd.get('lng') === '' ? null : +fd.get('lng');
    const up = {title: fd.get('title').trim() || null, caption: fd.get('caption').trim() || null, story: fd.get('story').trim() || null, taken_at: fd.get('taken_at') ? new Date(fd.get('taken_at')).toISOString() : null,
      place: fd.get('place').trim() || null, state: fd.get('state').trim().toUpperCase() || null, park_id: fd.get('park_id') || null, tags: fd.get('tags').split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
      favorite: !!fd.get('favorite'), hidden: !!fd.get('hidden'), hide_location: !!fd.get('hide_location'), section_id: fd.get('section_id') || null};
    if (up.hide_location){ up.lat = null; up.lng = null; if (lat != null){ up.gps_lat = lat; up.gps_lng = lng; } else if (!p.hide_location){ up.gps_lat = p.lat; up.gps_lng = p.lng; } }
    else { up.lat = lat ?? (p.hide_location ? p.gps_lat : null); up.lng = lng ?? (p.hide_location ? p.gps_lng : null); }
    must(await sb.from('photos').update(up).eq('id', id)); Object.assign(p, up);
    const want = new Set(fd.getAll('alb')); const had = new Set(ins);
    const add = [...want].filter(x => !had.has(x)), rem = [...had].filter(x => !want.has(x));
    for (const a of add) await addToAlbum(a, [id]);
    if (rem.length){ must(await sb.from('album_photos').delete().eq('photo_id', id).in('album_id', rem)); S.ap = S.ap.filter(x => !(x.photo_id === id && rem.includes(x.album_id))); }
    toast('Saved.'); m.close(); after && after();
  };
  $$('[data-cover]', f).forEach(b => b.onclick = async () => { const a = S.albums.find(x => x.id === b.dataset.cover); must(await sb.from('albums').update({cover_photo_id: id}).eq('id', a.id)); a.cover_photo_id = id; b.textContent = '(cover)'; makeOg(a).catch(() => {}); toast('Album cover set.'); });
  const del = $('[data-del]', f); del.onclick = async () => { if (!confirm('Delete this photo for good?')) return; await deletePhotos([id]); m.close(); toast('Deleted.'); after && after(); };
  const o = $('[data-orig]', f); if (o) o.onclick = async () => { const r = must(await sb.storage.from('originals').createSignedUrl(p.path_original, 600, {download: true})); location.href = r.signedUrl; };
}

/* ---------- social preview (Open Graph) image for an album ---------- */
async function makeOg(a){
  const cover = P(a.cover_photo_id) || albumPhotos(a.id)[0]; if (!cover) return;
  const im = await DC.loadImg(url(cover.path_display));
  await Promise.all([document.fonts.load('800 80px Fraunces'), document.fonts.load('500 24px "DM Mono"')]).catch(() => {});
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 630; const x = cv.getContext('2d');
  const r = Math.max(1200 / im.width, 630 / im.height); x.drawImage(im, (1200 - im.width * r) / 2, (630 - im.height * r) / 2, im.width * r, im.height * r);
  const gr = x.createLinearGradient(0, 200, 0, 630); gr.addColorStop(0, 'rgba(13,23,20,0)'); gr.addColorStop(1, 'rgba(13,23,20,.88)'); x.fillStyle = gr; x.fillRect(0, 0, 1200, 630);
  x.fillStyle = '#f3ead7'; let fs = 76; x.font = `800 ${fs}px Fraunces`; while (x.measureText(a.title).width > 1080 && fs > 40){ fs -= 4; x.font = `800 ${fs}px Fraunces`; }
  x.fillText(a.title, 60, 540); x.font = '500 24px "DM Mono"'; x.fillStyle = '#d9a443'; x.fillText(('DALE CAMPION · FIELD JOURNAL' + (a.start_date ? ' · ' + fdate(a.start_date, 'short').toUpperCase() : '')), 62, 586);
  const b = await new Promise(res => cv.toBlob(res, 'image/jpeg', .86));
  await put('media', `og/${a.id}.jpg`, b);
}

/* ---------- Albums tab ---------- */
function albumsTab(el){
  el.innerHTML = `<section class="dcard"><div class="lib-top"><div><p class="kicker mono">Trailheads</p><h2>${S.albums.length} albums</h2></div><button class="btn sign" data-new>+ New album</button></div>
<div class="alist">${S.albums.map(a => { const ps = albumPhotos(a.id); const c = P(a.cover_photo_id) || ps[0]; return `<button class="arow" data-id="${a.id}">${c ? `<img src="${url(c.path_thumb)}" alt="">` : '<span class="noimg"></span>'}<span><b>${esc(a.title)}</b><small class="mono">${ps.length} photos · ${esc(DC.frange(a.start_date, a.end_date) || 'no dates')} · <span class="vis">${a.visibility}</span>${a.is_sample ? ' · sample' : ''}</small></span><span aria-hidden="true">Edit ▸</span></button>`; }).join('') || '<p class="sub">No albums yet. Make one, or create one while uploading.</p>'}</div></section>`;
  $('[data-new]', el).onclick = async () => { const title = prompt('Album name?', 'New trip'); if (!title) return; let slug = slugify(title); if (S.albums.some(a => a.slug === slug)) slug += '-' + Math.random().toString(36).slice(2, 6);
    const a = must(await sb.from('albums').insert({title, slug, visibility: 'public'}).select('*').single()); S.albums.unshift(a); editAlbum(a.id, el); };
  $$('.arow', el).forEach(b => b.onclick = () => editAlbum(b.dataset.id, el));
}
function editAlbum(aid, el){
  const a = S.albums.find(x => x.id === aid);
  const pub = C.siteUrl + 'a/' + a.slug + '/', unl = C.siteUrl + 'album.html?t=' + a.share_token;
  el.innerHTML = `<section class="dcard"><button class="linkbtn" data-back>◂ All albums</button><div class="lib-top"><div><p class="kicker mono">Edit album</p><h2>${esc(a.title)}</h2></div><a class="btn ghost sm" href="album.html?${a.visibility === 'unlisted' ? 't=' + a.share_token : 'a=' + encodeURIComponent(a.slug)}" target="_blank" rel="noopener">Open it ↗</a></div>
<form class="dform" data-af><div class="row2"><label>Title<input type="text" name="title" value="${esc(a.title)}" required></label><label>Link name <small>used in the web address</small><input type="text" name="slug" value="${esc(a.slug)}" pattern="[a-z0-9-]+" required></label></div>
<label>Subtitle<input type="text" name="subtitle" value="${esc(a.subtitle || '')}" placeholder="One line about the trip"></label>
<label>Story <small>the intro at the top of the Field notes layout; blank lines make paragraphs</small><textarea name="story" rows="5">${esc(a.story || '')}</textarea></label>
<div class="row3"><label>Start date<input type="date" name="start_date" value="${a.start_date || ''}"></label><label>End date<input type="date" name="end_date" value="${a.end_date || ''}"></label><label>Park<select name="park_id">${parkOpts(a.park_id || '')}</select></label></div>
<fieldset><legend>Who can see it?</legend>
<label class="ck"><input type="radio" name="visibility" value="public" ${a.visibility === 'public' ? 'checked' : ''}> <b>Public</b> · listed on the site for everyone</label>
<label class="ck"><input type="radio" name="visibility" value="unlisted" ${a.visibility === 'unlisted' ? 'checked' : ''}> <b>Unlisted</b> · only people with the secret link</label>
<label class="ck"><input type="radio" name="visibility" value="private" ${a.visibility === 'private' ? 'checked' : ''}> <b>Private</b> · only you, when signed in</label></fieldset>
<label class="ck"><input type="checkbox" name="allow_download" ${a.allow_download ? 'checked' : ''}> Let visitors download photos from this album</label>
<div class="links"><p class="mono small">Public link</p><div class="linkrow"><code>${esc(pub)}</code><button type="button" class="btn ghost sm" data-copy="${esc(pub)}">Copy</button></div>
<p class="mono small">Secret link (works for unlisted and public)</p><div class="linkrow"><code>${esc(unl)}</code><button type="button" class="btn ghost sm" data-copy="${esc(unl)}">Copy</button></div></div>
<div class="dbar"><button class="btn sign" type="submit">Save album</button><button type="button" class="btn ghost sm danger" data-adel>Delete album (keeps the photos)</button></div></form></section>
<section class="dcard"><div class="lib-top"><div><p class="kicker mono">Photo order</p><h2 data-cnt></h2><p class="sub">Drag to reorder, or use the arrows. ★ sets the cover.</p></div><div class="dtop-acts"><button class="btn ghost sm" data-addp>+ From library</button><button class="btn sign sm" data-upl>Upload into this album</button></div></div><ol class="order" data-order></ol></section>`;
  $('[data-back]', el).onclick = () => albumsTab(el);
  $$('[data-copy]', el).forEach(b => b.onclick = () => DC.copy(b.dataset.copy));
  $('[data-af]', el).onsubmit = async e => {
    e.preventDefault(); const fd = new FormData(e.target);
    const up = {title: fd.get('title').trim(), slug: slugify(fd.get('slug')), subtitle: fd.get('subtitle').trim() || null, story: fd.get('story').trim() || null, start_date: fd.get('start_date') || null, end_date: fd.get('end_date') || null, park_id: fd.get('park_id') || null, visibility: fd.get('visibility'), allow_download: !!fd.get('allow_download'), updated_at: new Date().toISOString()};
    if (fd.has('section_id')) Object.assign(up, {section_id: fd.get('section_id') || null, country: (fd.get('country') || '').trim() || null, pin_lat: fd.get('pin_lat') ? +fd.get('pin_lat') : null, pin_lng: fd.get('pin_lng') ? +fd.get('pin_lng') : null});
    const r = await sb.from('albums').update(up).eq('id', aid); if (r.error){ toast(r.error.code === '23505' ? 'That link name is taken.' : r.error.message); return; }
    Object.assign(a, up); makeOg(a).catch(e => console.warn('og', e)); toast('Album saved.'); editAlbum(aid, el);
  };
  $('[data-adel]', el).onclick = async () => { if (!confirm('Delete this album? The photos stay in the library.')) return; must(await sb.from('albums').delete().eq('id', aid)); S.albums = S.albums.filter(x => x.id !== aid); S.ap = S.ap.filter(x => x.album_id !== aid); toast('Album deleted.'); albumsTab(el); };
  $('[data-addp]', el).onclick = () => picker({title: 'Add photos to ' + a.title, exclude: new Set(albumPhotos(aid).map(p => p.id)), onPick: async ids => { await addToAlbum(aid, ids); drawOrder(); }});
  $('[data-upl]', el).onclick = () => { S.preset = {albumId: aid, parkId: a.park_id || 'auto'}; tab('upload'); };
  const ol = $('[data-order]', el);
  function drawOrder(){
    const ps = albumPhotos(aid); $('[data-cnt]', el).textContent = ps.length + ' photos';
    ol.innerHTML = ps.map((p, i) => `<li draggable="true" data-id="${p.id}"><img src="${url(p.path_thumb)}" alt="${esc(p.title || 'Photo')}"><div class="ord-b"><button type="button" data-mv="-1" aria-label="Move earlier">◂</button><button type="button" data-cov aria-label="Make cover" aria-pressed="${a.cover_photo_id === p.id}">★</button><button type="button" data-mv="1" aria-label="Move later">▸</button><button type="button" data-rm aria-label="Remove from album">✕</button></div><span class="mono">${i + 1}</span></li>`).join('');
  }
  async function saveOrder(ids){ ids.forEach((id, i) => { const r = S.ap.find(x => x.album_id === aid && x.photo_id === id); if (r) r.position = i; }); must(await sb.from('album_photos').upsert(ids.map((id, i) => ({album_id: aid, photo_id: id, position: i})))); drawOrder(); }
  ol.onclick = async e => {
    const li = e.target.closest('li'); if (!li) return; const ids = albumPhotos(aid).map(p => p.id), i = ids.indexOf(li.dataset.id);
    const mv = e.target.closest('[data-mv]'); if (mv){ const j = i + +mv.dataset.mv; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; await saveOrder(ids); $(`li[data-id="${li.dataset.id}"] [data-mv="${mv.dataset.mv}"]`, ol)?.focus(); }
    if (e.target.closest('[data-cov]')){ must(await sb.from('albums').update({cover_photo_id: li.dataset.id}).eq('id', aid)); a.cover_photo_id = li.dataset.id; makeOg(a).catch(() => {}); toast('Cover set.'); drawOrder(); }
    if (e.target.closest('[data-rm]')){ must(await sb.from('album_photos').delete().eq('album_id', aid).eq('photo_id', li.dataset.id)); S.ap = S.ap.filter(x => !(x.album_id === aid && x.photo_id === li.dataset.id)); drawOrder(); }
  };
  let drag = null;
  ol.addEventListener('dragstart', e => { drag = e.target.closest('li'); drag && drag.classList.add('drag'); });
  ol.addEventListener('dragover', e => { e.preventDefault(); const over = e.target.closest('li'); if (!drag || !over || over === drag) return; const r = over.getBoundingClientRect(); ol.insertBefore(drag, (e.clientX - r.left) > r.width / 2 ? over.nextSibling : over); });
  ol.addEventListener('dragend', async () => { if (!drag) return; drag.classList.remove('drag'); drag = null; await saveOrder($$('li', ol).map(li => li.dataset.id)); });
  drawOrder();
}

/* ---------- Parks tab ---------- */
function parksTab(el){
  const first = id => S.visits.filter(v => v.park_id === id).sort((a, b) => a.visited_on < b.visited_on ? -1 : 1)[0];
  const nat = S.parks.filter(p => p.kind === 'national');
  el.innerHTML = `<section class="dcard"><div class="lib-top"><div><p class="kicker mono">Park passport</p><h2>${nat.filter(p => first(p.id)).length} of ${nat.length} national parks stamped</h2><p class="sub">Tap Stamp when you've been somewhere. Then add photos straight to that park.</p></div><button class="btn sign" data-addpark>+ Add a park</button></div>
<div class="lib-f"><input type="search" data-pq placeholder="Find a park…"><select data-pf>${opt('all', 'All parks')}${opt('v', 'Stamped')}${opt('n', 'Not yet')}${opt('custom', 'Parks you added')}</select></div>
<ul class="dparks" data-pl></ul></section>`;
  const ul = $('[data-pl]', el);
  function draw(){
    const q = $('[data-pq]', el).value.toLowerCase(), f = $('[data-pf]', el).value;
    ul.innerHTML = S.parks.filter(p => (!q || (p.name + ' ' + p.states).toLowerCase().includes(q)) && (f === 'all' || (f === 'v' && first(p.id)) || (f === 'n' && !first(p.id)) || (f === 'custom' && p.is_custom))).map(p => {
      const vs = S.visits.filter(v => v.park_id === p.id).sort((a, b) => a.visited_on < b.visited_on ? -1 : 1); const n = S.photos.filter(x => x.park_id === p.id).length;
      return `<li data-id="${p.id}" class="${vs.length ? 'v' : ''}"><div class="dp-h"><span class="ck" aria-hidden="true">✓</span><div><b>${esc(p.name)}</b><small class="mono">${esc(p.states || '')} · ${p.kind}${p.is_custom ? ' · added by you' : ''} · ${n} photos</small></div>
<div class="dp-a">${vs.length ? '' : `<input type="date" data-vd value="${new Date().toISOString().slice(0, 10)}" aria-label="Visit date"><button class="btn sign sm" data-stamp>Stamp it</button>`}<button class="btn ghost sm" data-up>Upload photos</button><button class="btn ghost sm" data-att>Attach from library</button><a class="btn ghost sm" href="park.html?p=${esc(p.code)}" target="_blank" rel="noopener">Page ↗</a><button class="btn ghost sm" data-links>Links</button>${p.is_custom ? '<button class="btn ghost sm danger" data-delpark>Remove park</button>' : ''}</div></div>
${vs.map(v => `<div class="dp-v" data-vid="${v.id}"><span class="mono">Visit</span><input type="date" value="${v.visited_on}" data-vdate aria-label="Visit date"><input type="text" value="${esc(v.note || '')}" data-vnote placeholder="Note (optional)" aria-label="Visit note"><button class="btn ghost sm" data-vsave>Save</button><button class="btn ghost sm danger" data-vdel>Remove</button>${v.is_sample ? '<span class="vis">sample</span>' : ''}</div>`).join('')}
${vs.length ? '<button class="linkbtn" data-again>+ Another visit</button>' : ''}</li>`; }).join('');
  }
  $('[data-pq]', el).oninput = draw; $('[data-pf]', el).onchange = draw;
  ul.onclick = async e => {
    const li = e.target.closest('li[data-id]'); if (!li) return; const pid = li.dataset.id, park = S.parks.find(p => p.id === pid);
    if (e.target.closest('[data-stamp]') || e.target.closest('[data-again]')){
      const d = $('[data-vd]', li) ? $('[data-vd]', li).value : new Date().toISOString().slice(0, 10);
      const v = must(await sb.from('park_visits').insert({park_id: pid, visited_on: d || new Date().toISOString().slice(0, 10)}).select('*').single()); S.visits.push(v); toast(park.name + ' stamped.'); draw();
    }
    const vrow = e.target.closest('[data-vid]');
    if (vrow && e.target.closest('[data-vsave]')){ const up = {visited_on: $('[data-vdate]', vrow).value, note: $('[data-vnote]', vrow).value.trim() || null}; must(await sb.from('park_visits').update(up).eq('id', vrow.dataset.vid)); Object.assign(S.visits.find(v => v.id === vrow.dataset.vid), up); toast('Visit saved.'); }
    if (vrow && e.target.closest('[data-vdel]')){ if (!confirm('Remove this visit?')) return; must(await sb.from('park_visits').delete().eq('id', vrow.dataset.vid)); S.visits = S.visits.filter(v => v.id !== vrow.dataset.vid); draw(); }
    if (e.target.closest('[data-up]')){ S.preset = {parkId: pid}; tab('upload'); }
    if (e.target.closest('[data-links]')) editLinks(park, draw);
    if (e.target.closest('[data-att]')) picker({title: 'Attach photos to ' + park.name, exclude: new Set(S.photos.filter(p => p.park_id === pid).map(p => p.id)), onPick: async ids => { must(await sb.from('photos').update({park_id: pid}).in('id', ids)); ids.forEach(id => P(id).park_id = pid); toast(ids.length + ' photos attached.'); draw(); }});
    if (e.target.closest('[data-delpark]')){ if (!confirm('Remove ' + park.name + ' from the roadmap? Its photos stay.')) return; must(await sb.from('parks').delete().eq('id', pid)); S.parks = S.parks.filter(p => p.id !== pid); S.visits = S.visits.filter(v => v.park_id !== pid); S.photos.forEach(p => { if (p.park_id === pid) p.park_id = null; }); draw(); }
  };
  $('[data-addpark]', el).onclick = () => {
    const m = modal(`<h2>Add a park</h2><p class="sub">State parks, national monuments, a favorite campground: anything you want on the roadmap. Tap the map to drop the pin.</p>
<form class="dform" data-np><label>Name<input type="text" name="name" required placeholder="e.g. Smith Rock State Park"></label><div class="row3"><label>Type<select name="kind">${opt('state', 'State park')}${opt('national', 'National park')}${opt('other', 'Other place')}</select></label><label>State<input type="text" name="states" maxlength="20" placeholder="OR"></label><label>Short name<input type="text" name="short_name" placeholder="Smith Rock"></label></div>
<div class="minimap" data-mm></div><div class="row2"><label>Latitude<input type="number" step="any" name="lat" required></label><label>Longitude<input type="number" step="any" name="lng" required></label></div>
<label>Official website <small>optional</small><input type="url" name="website" placeholder="https://stateparks.oregon.gov/…"></label><label>Google Maps link <small>optional: paste the park's Google Maps share link. Leave blank to search by name.</small><input type="url" name="maps_url" placeholder="https://maps.app.goo.gl/…"></label>
<div class="dbar"><button class="btn sign" type="submit">Add to the roadmap</button></div></form>`, {label: 'Add a park'});
    const f = $('[data-np]', m.el);
    setTimeout(() => { if (!window.L) return; const mp = DC.baseMap($('[data-mm]', m.el)); mp.setView([45.5, -120.5], 6); let mk;
      mp.on('click', e => { f.lat.value = e.latlng.lat.toFixed(5); f.lng.value = e.latlng.lng.toFixed(5); if (mk) mk.setLatLng(e.latlng); else mk = L.marker(e.latlng).addTo(mp); }); }, 60);
    f.onsubmit = async e => { e.preventDefault(); const fd = new FormData(f);
      const row = {name: fd.get('name').trim(), short_name: fd.get('short_name').trim() || null, kind: fd.get('kind'), states: fd.get('states').trim().toUpperCase() || null, lat: +fd.get('lat'), lng: +fd.get('lng'), website: (fd.get('website') || '').trim() || null, maps_url: (fd.get('maps_url') || '').trim() || null, is_custom: true, code: slugify(fd.get('name')).slice(0, 40) + '-' + Math.random().toString(36).slice(2, 5)};
      const p = must(await sb.from('parks').insert(row).select('*').single()); S.parks.push(p); S.parks.sort((a, b) => a.name.localeCompare(b.name)); m.close(); toast(p.name + ' is on the roadmap.'); draw(); };
  };
  draw();
}

function editLinks(park, after){
  const L = DC.parkLinks(park);
  const m = modal(`<h2>Links for ${esc(park.name)}</h2><p class="sub">These show when someone taps the park's pin on the map, and on its park page.</p>
<form class="dform" data-lf><label>Official website <small>${park.kind === 'national' && !park.is_custom ? 'filled in from the National Park Service' : 'optional'}</small><input type="url" name="website" value="${esc(park.website || '')}" placeholder="https://…"></label>
<label>Google Maps link <small>paste a Google Maps share link, or leave blank to search “${esc(DC.gq(park))}”</small><input type="url" name="maps_url" value="${esc(park.maps_url || '')}" placeholder="https://maps.app.goo.gl/…"></label>
<p class="sub small">Right now the Maps button opens: <a href="${esc(L.maps)}" target="_blank" rel="noopener">${esc(L.maps.length > 70 ? L.maps.slice(0, 70) + '…' : L.maps)}</a></p>
<div class="dbar"><button class="btn sign" type="submit">Save links</button></div></form>`, {label: 'Park links'});
  $('[data-lf]', m.el).onsubmit = async e => { e.preventDefault(); const fd = new FormData(e.target);
    const up = {website: fd.get('website').trim() || null, maps_url: fd.get('maps_url').trim() || null};
    must(await sb.from('parks').update(up).eq('id', park.id)); Object.assign(park, up); m.close(); toast('Links saved.'); after && after(); };
}

/* ---------- Trips tab ---------- */
function tripsTab(el){
  const today = new Date().toISOString().slice(0, 10), PN = id => (S.parks.find(p => p.id === id) || {}).short_name || (S.parks.find(p => p.id === id) || {}).name || '?';
  el.innerHTML = `<section class="dcard"><div class="lib-top"><div><p class="kicker mono">Road trips</p><h2>${S.trips.length} trip${S.trips.length === 1 ? '' : 's'}</h2><p class="sub">Plan on the map: pick parks, sort them, see the miles, then save. Mark a trip public to show it on the site.</p></div><a class="btn sign" href="trips.html#planner">Open the planner ▸</a></div>
<div class="alist">${S.trips.map(t => `<div class="arow trow" data-id="${t.id}"><span class="noimg tico" aria-hidden="true">${(t.park_ids || []).length}</span><span><b>${esc(t.title)}</b><small class="mono">${esc(DC.frange(t.start_date, t.end_date) || 'no dates')} · ${t.status === 'done' ? 'done' : t.end_date && t.end_date < today ? 'past' : 'planned'} · <span class="vis">${t.visibility}</span>${t.miles ? ' · ~' + Math.round(t.miles).toLocaleString() + ' mi' : ''}</small><small>${esc((t.park_ids || []).map(PN).join(' → '))}</small></span>
<span class="tacts"><a class="btn ghost sm" href="trips.html?trip=${t.id}">Open</a><button class="btn ghost sm" data-vis>${t.visibility === 'public' ? 'Make private' : 'Make public'}</button><button class="btn ghost sm danger" data-del>Delete</button></span></div>`).join('') || '<p class="sub">No trips yet.</p>'}</div></section>`;
  el.onclick = async e => { const row = e.target.closest('.trow'); if (!row) return; const t = S.trips.find(x => x.id === row.dataset.id);
    if (e.target.closest('[data-vis]')){ const v = t.visibility === 'public' ? 'private' : 'public'; must(await sb.from('trips').update({visibility: v}).eq('id', t.id)); t.visibility = v; toast(v === 'public' ? 'Trip is on the public Trips page.' : 'Trip is private now.'); tripsTab(el); }
    if (e.target.closest('[data-del]')){ if (!confirm(`Delete "${t.title}"?`)) return; must(await sb.from('trips').delete().eq('id', t.id)); S.trips = S.trips.filter(x => x.id !== t.id); tripsTab(el); }
  };
}

/* ---------- Settings tab ---------- */
function settingsTab(el){
  const used = S.photos.reduce((s, p) => s + (+p.bytes_total || 0), 0), cap = 1024 ** 3, pct = Math.min(100, used / cap * 100);
  const samples = {p: S.photos.filter(p => p.is_sample).length, a: S.albums.filter(a => a.is_sample).length, v: S.visits.filter(v => v.is_sample).length};
  el.innerHTML = `<div class="dgrid2"><section class="dcard"><p class="kicker mono">The site</p><h2>Name <span class="amp">&amp;</span> headline</h2>
<form class="dform" data-sf><label>Site name<input type="text" name="title" value="${esc(S.site.title || '')}"></label><label>Tagline <small>under the big headline on the home page</small><input type="text" name="tagline" value="${esc(S.site.tagline || '')}"></label>
<label class="ck"><input type="checkbox" name="keep_originals" ${S.site.keep_originals !== false ? 'checked' : ''}> Keep full-size originals when uploading (default)</label>
<div class="dbar"><button class="btn sign" type="submit">Save</button></div></form>
<p class="kicker mono" style="margin-top:30px">Home page slides</p><p class="sub">${(S.site.hero_photo_ids || []).length ? (S.site.hero_photo_ids || []).length + ' photos picked.' : 'Right now the slides are picked automatically from album covers and favorites.'}</p>
<div class="dbar"><button class="btn ghost sm" data-hero>Pick the slides</button>${(S.site.hero_photo_ids || []).length ? '<button class="btn ghost sm" data-heroclr>Go back to automatic</button>' : ''}</div></section>
<section class="dcard"><p class="kicker mono">Storage</p><h2>${(used / 1024 ** 2).toFixed(0)} MB of about 1 GB used</h2><div class="pbar"><i style="width:${pct.toFixed(1)}%"></i></div><p class="sub">The free plan holds about 1 GB. Each photo takes around 0.5 MB for the web copies, plus the original if you keep it (phone photos are 2–6 MB). Turning off "keep originals" fits roughly four times as many photos.</p>
<p class="kicker mono" style="margin-top:30px">Sample content</p><p class="sub">${samples.p} sample photos, ${samples.a} sample albums and ${samples.v} sample park stamps came with the site so it wasn't empty on day one.</p><div class="dbar"><button class="btn ember sm" data-samples ${samples.p + samples.a + samples.v ? '' : 'disabled'}>Remove all sample content</button></div>
<p class="kicker mono" style="margin-top:30px">Password</p><form class="dform" data-pw><label>New password<input type="password" name="pw" minlength="8" autocomplete="new-password" required></label><div class="dbar"><button class="btn ghost sm" type="submit">Change my password</button></div></form>
<p class="kicker mono" style="margin-top:30px">Rangers</p><p class="sub">Emails allowed to edit the site.</p><ul class="admins">${S.admins.map(a => `<li><span class="mono">${esc(a.email)}</span>${a.email !== S.user.email ? `<button class="linkbtn" data-rmadmin="${esc(a.email)}">remove</button>` : ' <small>(you)</small>'}</li>`).join('')}</ul>
<form class="dform" data-ad><label>Add an email<input type="email" name="email" required></label><div class="dbar"><button class="btn ghost sm" type="submit">Add</button></div><p class="sub small">They also need a login. Reese can create one for them.</p></form></section></div>`;
  $('[data-sf]', el).onsubmit = async e => { e.preventDefault(); const fd = new FormData(e.target); const up = {title: fd.get('title').trim() || 'Dale Campion', tagline: fd.get('tagline').trim(), keep_originals: !!fd.get('keep_originals'), updated_at: new Date().toISOString()}; must(await sb.from('site').update(up).eq('id', 1)); Object.assign(S.site, up); toast('Saved.'); };
  $('[data-hero]', el).onclick = () => picker({title: 'Pick up to 7 home page slides', max: 7, onPick: async ids => { must(await sb.from('site').update({hero_photo_ids: ids}).eq('id', 1)); S.site.hero_photo_ids = ids; toast('Slides set.'); settingsTab(el); }});
  const hc = $('[data-heroclr]', el); if (hc) hc.onclick = async () => { must(await sb.from('site').update({hero_photo_ids: []}).eq('id', 1)); S.site.hero_photo_ids = []; settingsTab(el); };
  $('[data-samples]', el).onclick = async () => {
    if (!confirm('Remove every sample photo, album, journal post and park stamp? Your own photos are not touched.')) return;
    const b = $('[data-samples]', el); b.disabled = true; b.textContent = 'Clearing the trail…';
    const sa = S.albums.filter(a => a.is_sample).map(a => a.id);
    if (sa.length){ must(await sb.from('albums').delete().in('id', sa)); await sb.storage.from('media').remove(sa.map(id => `og/${id}.jpg`)); S.albums = S.albums.filter(a => !a.is_sample); S.ap = S.ap.filter(x => !sa.includes(x.album_id)); }
    await deletePhotos(S.photos.filter(p => p.is_sample).map(p => p.id));
    must(await sb.from('park_visits').delete().eq('is_sample', true)); S.visits = S.visits.filter(v => !v.is_sample);
    if ((S.posts || []).some(p => p.is_sample)){ await sb.from('posts').delete().eq('is_sample', true); S.posts = S.posts.filter(p => !p.is_sample); }
    toast('Samples removed. The site is all yours.'); settingsTab(el);
  };
  $('[data-pw]', el).onsubmit = async e => { e.preventDefault(); const r = await sb.auth.updateUser({password: new FormData(e.target).get('pw')}); toast(r.error ? r.error.message : 'Password changed.'); e.target.reset(); };
  $('[data-ad]', el).onsubmit = async e => { e.preventDefault(); const em = new FormData(e.target).get('email').trim().toLowerCase(); must(await sb.from('admin_emails').insert({email: em})); S.admins.push({email: em}); settingsTab(el); };
  $$('[data-rmadmin]', el).forEach(b => b.onclick = async () => { if (!confirm('Remove ' + b.dataset.rmadmin + '?')) return; must(await sb.from('admin_emails').delete().eq('email', b.dataset.rmadmin)); S.admins = S.admins.filter(a => a.email !== b.dataset.rmadmin); settingsTab(el); });
}

window.DCD = {sb, S, processFile, makeOg, nearestPark, dominant, loadAll, tab, albumsTab, settingsTab, parkOpts, albumOpts, slugify, must, albumPhotos, addToAlbum, P, put, token};
start().catch(e => { console.error(e); root.innerHTML = `<div class="wrap"><p class="derr">Something went wrong loading the dashboard: ${esc(e.message || e)}</p></div>`; });
})();
