/* Ranger station extras: Journal (blog editor), Sections manager, album section + map pin, library clip badges, storage meter with clips */
(function(){
'use strict';
const D = window.DCD; if (!D) return;
const {sb, S, must} = D;
const {$, $$, esc, url, fdate, toast, modal} = DC;
const slugify = D.slugify;
const opt = (v, n, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(n)}</option>`;
const isVid = p => DC.isVid(p);
const secName = id => (S.sections.find(s => s.id === id) || {}).title || 'No section';
const STATUS = {draft: 'Draft', published: 'Published', unlisted: 'Unlisted (secret link)', private: 'Private (only you)'};

/* ======================= Sections tab ======================= */
const THEMES = {passport: 'Park passport', scrapbook: 'Family scrapbook', overseas: 'International passport & world map', journal: 'Field journal'};
function sectionsTab(el){
  el.innerHTML = `<section class="dcard"><div class="lib-top"><div><p class="kicker mono">The journal in parts</p><h2>Sections</h2><p class="sub">Each section has its own page with its albums, clips and journal posts. Add a new section any time, like "Motorcycle trips" or "Grandkids".</p></div><button class="btn sign" data-snew>+ New section</button></div>
<div class="slist">${S.sections.map(s => { const na = S.albums.filter(a => a.section_id === s.id).length, np = S.posts.filter(p => p.section_id === s.id).length;
    return `<div class="srow" data-id="${s.id}"><i class="si si-${esc(s.theme)}" aria-hidden="true"></i><span><b>${esc(s.title)}</b><small class="mono">${esc(THEMES[s.theme] || s.theme)} · ${na} album${na === 1 ? '' : 's'} · ${np} post${np === 1 ? '' : 's'} · new albums start ${esc(s.default_album_visibility)}</small></span>
<span class="sacts"><a class="btn ghost sm" href="section.html?s=${encodeURIComponent(s.slug)}" target="_blank" rel="noopener">View ↗</a><button class="btn ghost sm" data-sedit>Edit</button>${s.is_builtin ? '' : '<button class="btn ghost sm danger" data-sdel>Delete</button>'}</span></div>`; }).join('')}</div></section>`;
  $('[data-snew]', el).onclick = () => editSection(null, el);
  el.onclick = async e => {
    const row = e.target.closest('.srow'); if (!row) return;
    const s = S.sections.find(x => x.id === row.dataset.id);
    if (e.target.closest('[data-sedit]')) editSection(s, el);
    if (e.target.closest('[data-sdel]')){
      if (!confirm(`Delete the section "${s.title}"? Its albums and posts stay, but move to no section.`)) return;
      must(await sb.from('sections').delete().eq('id', s.id)); S.sections = S.sections.filter(x => x.id !== s.id); toast('Section deleted.'); sectionsTab(el);
    }
  };
}
function editSection(s, el){
  const n = s || {title: '', slug: '', theme: 'journal', tagline: '', intro: '', default_album_visibility: 'public'};
  const m = modal(`<h2>${s ? 'Edit section' : 'New section'}</h2><form class="dform" data-sf>
<label>Section name<input type="text" name="title" value="${esc(n.title)}" required maxlength="80" placeholder="e.g. Motorcycle trips"></label>
<label>Web address name <small>letters, numbers and dashes</small><input type="text" name="slug" value="${esc(n.slug)}" pattern="[a-z0-9-]+" ${s && s.is_builtin ? 'readonly' : ''}></label>
<label>Look<select name="theme">${Object.entries(THEMES).map(([k, v]) => opt(k, v, n.theme === k)).join('')}</select></label>
<label>Short line under the name<input type="text" name="tagline" value="${esc(n.tagline || '')}" maxlength="200"></label>
<label>Intro paragraph<textarea name="intro" rows="3" maxlength="3000">${esc(n.intro || '')}</textarea></label>
<label>New albums in this section start as<select name="default_album_visibility">${['public', 'unlisted', 'private'].map(v => opt(v, STATUS[v] || v, n.default_album_visibility === v)).join('')}</select></label>
<div class="dbar"><button class="btn sign" type="submit">Save section</button></div></form>`, {label: 'Edit section'});
  const f = $('[data-sf]', m.el), ti = $('[name=title]', f), sl = $('[name=slug]', f);
  if (!s) ti.oninput = () => sl.value = slugify(ti.value);
  f.onsubmit = async e => {
    e.preventDefault(); const fd = new FormData(f);
    const row = {title: fd.get('title').trim(), slug: slugify(fd.get('slug') || fd.get('title')), theme: fd.get('theme'), tagline: fd.get('tagline').trim() || null, intro: fd.get('intro').trim() || null, default_album_visibility: fd.get('default_album_visibility'), updated_at: new Date().toISOString()};
    if (s && s.is_builtin) delete row.slug;
    const r = s ? await sb.from('sections').update(row).eq('id', s.id).select('*').single() : await sb.from('sections').insert(Object.assign({sort: Math.max(0, ...S.sections.map(x => x.sort)) + 1}, row)).select('*').single();
    if (r.error){ toast(r.error.code === '23505' ? 'That web address name is taken.' : r.error.message); return; }
    if (s) Object.assign(s, r.data); else S.sections.push(r.data);
    m.close(); toast('Section saved.'); sectionsTab(el);
  };
}

/* ======================= Journal tab: list + editor ======================= */
function journalTab(el){
  if (S.editPost) return editor(el, S.editPost);
  const f = S.jfilter || '';
  const list = S.posts.filter(p => !f || p.section_id === f || (f === 'none' && !p.section_id));
  el.innerHTML = `<section class="dcard"><div class="lib-top"><div><p class="kicker mono">Journal · Blog</p><h2>${S.posts.length} journal post${S.posts.length === 1 ? '' : 's'}</h2><p class="sub">Write about a trip, a family day or anywhere you've been. Save a draft, then publish when it's ready.</p></div>
<div class="dtop-acts"><select data-jf aria-label="Filter by section">${opt('', 'All sections', !f)}${S.sections.map(s => opt(s.id, s.title, f === s.id)).join('')}${opt('none', 'No section', f === 'none')}</select><button class="btn sign" data-pnew>+ Write a post</button></div></div>
<div class="plist">${list.map(p => { const c = D.P(p.cover_photo_id); return `<div class="prow" data-id="${p.id}"><span class="pthumb">${c ? `<img src="${url(c.path_thumb)}" alt="">` : ''}${c && isVid(c) ? '<i class="pthumb-v">▶</i>' : ''}</span>
<span><b>${esc(p.title || 'Untitled')}</b><small class="mono">${esc(fdate(p.posted_on))} · ${esc(secName(p.section_id))} · <span class="st st-${esc(p.status)}">${esc(STATUS[p.status])}</span>${p.is_sample ? ' · sample' : ''}</small></span>
<span class="sacts"><button class="btn sign sm" data-pedit>Edit</button><a class="btn ghost sm" href="post.html?p=${encodeURIComponent(p.slug)}${p.status !== 'published' ? '&t=' + encodeURIComponent(p.share_token || '') : ''}" target="_blank" rel="noopener">View ↗</a><button class="btn ghost sm danger" data-pdel>Delete</button></span></div>`; }).join('') || '<p class="sub">No posts yet. Tap "Write a post" to start.</p>'}</div></section>`;
  $('[data-jf]', el).onchange = e => { S.jfilter = e.target.value; journalTab(el); };
  $('[data-pnew]', el).onclick = async () => {
    const slug = 'untitled-' + Math.random().toString(36).slice(2, 7);
    const sec = S.jfilter && S.jfilter !== 'none' ? S.jfilter : null;
    const p = must(await sb.from('posts').insert({slug, title: '', status: 'draft', section_id: sec}).select('*').single());
    S.posts.unshift(p); S.editPost = p.id; journalTab(el);
  };
  el.onclick = async e => {
    const row = e.target.closest('.prow'); if (!row) return; const p = S.posts.find(x => x.id === row.dataset.id);
    if (e.target.closest('[data-pedit]')){ S.editPost = p.id; journalTab(el); }
    if (e.target.closest('[data-pdel]')){ if (!confirm(`Delete the post "${p.title || 'Untitled'}" for good?`)) return; must(await sb.from('posts').delete().eq('id', p.id)); S.posts = S.posts.filter(x => x.id !== p.id); toast('Post deleted.'); journalTab(el); }
  };
}

let quillP;
function loadQuill(){
  if (quillP) return quillP;
  quillP = new Promise((res, rej) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.snow.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  return quillP;
}
let ridesList;
async function rides(){ if (!ridesList){ try { ridesList = (await (await fetch('assets/data/rides.json')).json()).rides || []; } catch(e){ ridesList = []; } } return ridesList; }

async function editor(el, pid){
  const p = S.posts.find(x => x.id === pid); if (!p){ S.editPost = null; return journalTab(el); }
  const rl = await rides();
  const cr = await sb.from('custom_rides').select('id,name').order('created_at', {ascending: false});
  const cover = D.P(p.cover_photo_id);
  const uniq = base => { let s = slugify(base) || 'post'; if (S.posts.some(x => x.slug === s && x.id !== p.id)) s += '-' + Math.random().toString(36).slice(2, 6); return s; };
  el.innerHTML = `<section class="dcard jed"><div class="lib-top"><button class="linkbtn" data-back>◂ All journal posts</button><p class="mono jed-state" data-state aria-live="polite">${esc(STATUS[p.status])}</p></div>
<div class="jed-grid"><div class="jed-main">
<label class="sr" for="jt">Post title</label><textarea id="jt" class="jed-title" rows="1" placeholder="Title of your post" maxlength="200">${esc(p.title)}</textarea>
<div class="jed-toolbar" id="jtoolbar" role="toolbar" aria-label="Formatting">
<span class="ql-formats"><select class="ql-header" aria-label="Text style"><option selected></option><option value="2"></option><option value="3"></option></select></span>
<span class="ql-formats"><button class="ql-bold" aria-label="Bold"></button><button class="ql-italic" aria-label="Italic"></button><button class="ql-underline" aria-label="Underline"></button></span>
<span class="ql-formats"><button class="ql-list" value="bullet" aria-label="Bullet list"></button><button class="ql-blockquote" aria-label="Quote"></button><button class="ql-link" aria-label="Link"></button></span>
<span class="ql-formats"><button class="ql-clean" aria-label="Clear formatting"></button></span>
<span class="ql-formats"><button type="button" class="jt-media" data-ins-photo>🖼 Add photo</button><button type="button" class="jt-media" data-ins-video>▶ Add video clip</button></span>
</div>
<div id="jeditor" class="jed-body"></div></div>
<aside class="jed-side">
<p class="kicker mono">Publishing</p>
<div class="jed-status" role="radiogroup" aria-label="Who can see this post">${[['draft', 'Draft', 'Only you, while you write'], ['published', 'Published', 'Everyone, listed in the Journal'], ['unlisted', 'Unlisted', 'Only people with the secret link'], ['private', 'Private', 'Only you, when signed in']].map(([k, n, d]) => `<label class="jst"><input type="radio" name="status" value="${k}" ${p.status === k ? 'checked' : ''}><b>${n}</b><small>${d}</small></label>`).join('')}</div>
<div class="dbar jed-save"><button class="btn sign" data-save>Save</button><button class="btn ghost" data-pub>${p.status === 'published' ? 'Update' : 'Publish'}</button></div>
<p class="mono small jed-auto" data-auto></p>
<div class="links" data-links></div>
<p class="kicker mono" style="margin-top:22px">Details</p>
<div class="dform">
<label>Date<input type="date" name="posted_on" value="${esc(p.posted_on || '')}"></label>
<label>Section<select name="section_id">${opt('', 'No section', !p.section_id)}${S.sections.map(s => opt(s.id, s.title, s.id === p.section_id)).join('')}</select></label>
<label>Short summary <small>shown on the journal cards</small><textarea name="excerpt" rows="3" maxlength="600">${esc(p.excerpt || '')}</textarea></label>
<label>Web address name<input type="text" name="slug" value="${esc(p.slug)}" pattern="[a-z0-9-]+"></label>
</div>
<p class="kicker mono" style="margin-top:22px">Cover</p>
<div class="jed-cover" data-cover>${cover ? `<img src="${url(cover.path_thumb)}" alt="">` : '<span class="mono small">No cover yet</span>'}</div>
<div class="dbar"><button class="btn ghost sm" data-cover-pick>${cover ? 'Change cover' : 'Pick a cover'}</button>${cover ? '<button class="btn ghost sm" data-cover-rm>Remove</button>' : ''}</div>
<details class="dmore"><summary>Link to an album, park, trip or ride</summary><div class="dform">
<label>Album<select name="album_id">${D.albumOpts(p.album_id || '')}</select></label>
<label>Park<select name="park_id">${D.parkOpts(p.park_id || '')}</select></label>
<label>Trip<select name="trip_id">${opt('', 'No trip', !p.trip_id)}${(S.trips || []).map(t => opt(t.id, t.title, t.id === p.trip_id)).join('')}</select></label>
<label>Ride<select name="ride">${opt('', 'No ride', !p.ride_id && !p.custom_ride_id)}${rl.length ? `<optgroup label="Road atlas rides">${rl.map(r => opt('r:' + r.id, r.name, p.ride_id === r.id)).join('')}</optgroup>` : ''}${(cr.data || []).length ? `<optgroup label="My rides">${cr.data.map(r => opt('c:' + r.id, r.name, p.custom_ride_id === r.id)).join('')}</optgroup>` : ''}</select></label>
</div></details>
<div class="dbar" style="margin-top:22px"><button class="btn ghost sm danger" data-pdel>Delete this post</button></div>
</aside></div></section>`;
  const side = $('.jed-side', el);
  const title = $('#jt', el);
  const grow = () => { title.style.height = 'auto'; title.style.height = title.scrollHeight + 'px'; }; title.oninput = grow; setTimeout(grow, 0);
  $('[data-back]', el).onclick = async () => { await save(true); S.editPost = null; journalTab(el); };

  await loadQuill();
  const BlockEmbed = Quill.import('blots/block/embed');
  class PhotoBlot extends BlockEmbed {
    static create(v){ const n = super.create(); const img = document.createElement('img'); img.setAttribute('src', v.src); img.setAttribute('alt', v.alt || ''); if (v.id) img.setAttribute('data-photo', v.id); n.appendChild(img); if (v.caption){ const c = document.createElement('figcaption'); c.textContent = v.caption; n.appendChild(c); } return n; }
    static value(n){ const img = $('img', n) || {}; const c = $('figcaption', n); return {src: img.getAttribute && img.getAttribute('src'), alt: img.getAttribute && img.getAttribute('alt'), id: img.getAttribute && img.getAttribute('data-photo'), caption: c ? c.textContent : ''}; }
  }
  PhotoBlot.blotName = 'dcphoto'; PhotoBlot.tagName = 'figure'; PhotoBlot.className = 'dc-photo';
  class VideoBlot extends BlockEmbed {
    static create(v){ const n = super.create(); const vid = document.createElement('video'); vid.setAttribute('src', v.src); vid.setAttribute('controls', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('preload', 'metadata'); if (v.poster) vid.setAttribute('poster', v.poster); if (v.id) vid.setAttribute('data-photo', v.id); n.appendChild(vid); if (v.caption){ const c = document.createElement('figcaption'); c.textContent = v.caption; n.appendChild(c); } return n; }
    static value(n){ const v = $('video', n) || {}; const c = $('figcaption', n); return {src: v.getAttribute && v.getAttribute('src'), poster: v.getAttribute && v.getAttribute('poster'), id: v.getAttribute && v.getAttribute('data-photo'), caption: c ? c.textContent : ''}; }
  }
  VideoBlot.blotName = 'dcvideo'; VideoBlot.tagName = 'figure'; VideoBlot.className = 'dc-video';
  Quill.register(PhotoBlot, true); Quill.register(VideoBlot, true);
  const q = new Quill('#jeditor', {theme: 'snow', placeholder: 'Start writing here…', modules: {toolbar: '#jtoolbar'}});
  const html0 = p.body_html || '';
  if (html0) q.clipboard.dangerouslyPasteHTML(DC.clean(html0));
  DC.resolveMedia($('#jeditor', el), S.photos);

  let dirty = false, saving = false, slugTouched = !/^untitled-/.test(p.slug);
  const markDirty = () => { dirty = true; $('[data-auto]', el).textContent = 'Unsaved changes'; };
  q.on('text-change', (d, o, src) => { if (src === 'user') markDirty(); });
  title.addEventListener('input', () => { markDirty(); if (!slugTouched) $('[name=slug]', side).value = uniq(title.value); });
  $('[name=slug]', side).addEventListener('input', () => slugTouched = true);
  $$('input,select,textarea', side).forEach(i => i.addEventListener('change', markDirty));

  function links(){
    const pub = DC.C.siteUrl + 'post.html?p=' + encodeURIComponent(p.slug), sec = DC.C.siteUrl + 'post.html?t=' + encodeURIComponent(p.share_token || '');
    $('[data-links]', el).innerHTML = `<p class="mono small">Post link</p><div class="linkrow"><code>${esc(pub)}</code><button type="button" class="btn ghost sm" data-copy="${esc(pub)}">Copy</button></div>
<p class="mono small">Secret link (for unlisted or private posts)</p><div class="linkrow"><code>${esc(sec)}</code><button type="button" class="btn ghost sm" data-copy="${esc(sec)}">Copy</button></div>`;
    $$('[data-copy]', el).forEach(b => b.onclick = () => DC.copy(b.dataset.copy));
  }
  links();

  async function save(silent, forceStatus){
    if (saving) return; saving = true;
    const fd = new FormData(); $$('input,select,textarea', side).forEach(i => { if (i.name && (i.type !== 'radio' || i.checked)) fd.set(i.name, i.value); });
    const ride = fd.get('ride') || '';
    const status = forceStatus || fd.get('status') || p.status;
    const body = DC.clean($('.ql-editor', el).innerHTML).replace(/<p><br><\/p>$/, '');
    const up = {title: title.value.trim(), body_html: body, posted_on: fd.get('posted_on') || p.posted_on, section_id: fd.get('section_id') || null, excerpt: (fd.get('excerpt') || '').trim() || null,
      slug: slugify(fd.get('slug') || title.value || p.slug), album_id: fd.get('album_id') || null, park_id: fd.get('park_id') || null, trip_id: fd.get('trip_id') || null,
      ride_id: ride.startsWith('r:') ? ride.slice(2) : null, custom_ride_id: ride.startsWith('c:') ? ride.slice(2) : null, status, cover_photo_id: p.cover_photo_id || null, updated_at: new Date().toISOString()};
    if (status === 'published' && !p.published_at) up.published_at = new Date().toISOString();
    if (/^untitled-/.test(up.slug) && up.title) up.slug = uniq(up.title);
    const r = await sb.from('posts').update(up).eq('id', p.id).select('*').single();
    saving = false;
    if (r.error){ toast(r.error.code === '23505' ? 'That web address name is taken. Try another.' : 'Could not save: ' + r.error.message); return false; }
    Object.assign(p, r.data); dirty = false;
    $('[data-state]', el).textContent = STATUS[p.status];
    $('[data-auto]', el).textContent = 'Saved ' + new Date().toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
    const rb = $(`[name=status][value="${p.status}"]`, side); if (rb) rb.checked = true;
    $('[name=slug]', side).value = p.slug; links();
    $('[data-pub]', el).textContent = p.status === 'published' ? 'Update' : 'Publish';
    if (!silent) toast(p.status === 'published' ? 'Saved and published.' : 'Saved.');
    return true;
  }
  $('[data-save]', el).onclick = () => save(false);
  $('[data-pub]', el).onclick = async () => { if (!title.value.trim()){ toast('Give the post a title first.'); title.focus(); return; } await save(false, 'published'); };
  const autoT = setInterval(() => { if (!document.body.contains(el) || !$('#jeditor', el)) return clearInterval(autoT); if (dirty && p.status === 'draft') save(true); }, 25000);

  // insert media from the library
  const insert = kind => mediaPicker({kind, onPick: p => {
    const range = q.getSelection(true) || {index: q.getLength()};
    if (kind === 'video') q.insertEmbed(range.index, 'dcvideo', {src: url(p.path_video), poster: url(p.path_display || p.path_thumb), id: p.id, caption: p.caption || ''}, 'user');
    else q.insertEmbed(range.index, 'dcphoto', {src: url(p.path_display), id: p.id, alt: p.title || '', caption: p.caption || ''}, 'user');
    q.setSelection(range.index + 1, 0, 'user'); markDirty();
  }});
  $('[data-ins-photo]', el).onclick = () => insert('photo');
  $('[data-ins-video]', el).onclick = () => insert('video');
  $('[data-cover-pick]', el).onclick = () => mediaPicker({kind: 'any', onPick: async m => { p.cover_photo_id = m.id; await save(true); editor(el, pid); }});
  const crm = $('[data-cover-rm]', el); if (crm) crm.onclick = async () => { p.cover_photo_id = null; await save(true); editor(el, pid); };
  $('[data-pdel]', el).onclick = async () => { if (!confirm('Delete this post for good?')) return; must(await sb.from('posts').delete().eq('id', p.id)); S.posts = S.posts.filter(x => x.id !== p.id); S.editPost = null; toast('Post deleted.'); journalTab(el); };
}

/* media picker: photos and/or clips from the library (admin sees everything) */
function mediaPicker({kind = 'any', onPick}){
  const list = S.photos.filter(p => kind === 'any' || (kind === 'video' ? isVid(p) : !isVid(p)));
  const m = modal(`<h2>${kind === 'video' ? 'Pick a video clip' : kind === 'photo' ? 'Pick a photo' : 'Pick a photo or clip'}</h2><p class="sub">${list.length} in the library. Tap one to use it.</p><input type="search" data-mp="q" placeholder="Search…" style="width:100%;margin:12px 0"><div class="pgrid" data-mp="grid"></div>`, {label: 'Pick media'});
  const gr = $('[data-mp=grid]', m.el);
  const draw = (qq = '') => gr.innerHTML = list.filter(p => !qq || [p.title, p.caption, p.place, (p.tags || []).join(' ')].join(' ').toLowerCase().includes(qq)).slice(0, 400).map(p => `<button class="pk${isVid(p) ? ' is-video' : ''}" data-id="${p.id}"><img src="${url(p.path_thumb)}" alt="${esc(p.title || '')}" loading="lazy">${isVid(p) ? DC.PLAY : ''}</button>`).join('') || '<p class="sub">Nothing here yet.</p>';
  draw(); $('[data-mp=q]', m.el).oninput = e => draw(e.target.value.toLowerCase());
  gr.onclick = e => { const b = e.target.closest('.pk'); if (!b) return; const p = D.P(b.dataset.id); m.close(); onPick(p); };
}

/* ======================= Albums: section + overseas map pin + quick privacy ======================= */
function enhanceAlbumEdit(){
  const form = $('[data-af]'); if (!form || $('[data-asecfield]', form)) return;
  const back = $('[data-back]'); const aid = null;
  // find album by slug field
  const slug = $('[name=slug]', form).value; const a = S.albums.find(x => x.slug === slug); if (!a) return;
  const sec = S.sections.find(s => s.id === a.section_id);
  const vis = $('fieldset', form);
  vis.insertAdjacentHTML('beforebegin', `<label data-asecfield>Section<select name="section_id">${opt('', 'No section', !a.section_id)}${S.sections.map(s => opt(s.id, s.title, s.id === a.section_id)).join('')}</select></label>`);
  vis.insertAdjacentHTML('afterend', `<fieldset class="pinfield" data-pin><legend>Map pin <small>for the world map on Europe &amp; Overseas (optional: otherwise uses the photos' GPS)</small></legend>
<div class="row3"><label>Country<input type="text" name="country" value="${esc(a.country || '')}" placeholder="e.g. Italy" maxlength="60"></label><label>Latitude<input type="number" step="any" name="pin_lat" value="${a.pin_lat ?? ''}"></label><label>Longitude<input type="number" step="any" name="pin_lng" value="${a.pin_lng ?? ''}"></label></div>
<p class="sub small">Or tap the map to drop the pin.</p><div class="map pin-map" data-pinmap></div></fieldset>`);
  // quick privacy buttons
  vis.insertAdjacentHTML('afterbegin', `<div class="qvis" role="group" aria-label="Quick privacy"><span class="mono small">Quick:</span>${[['public', 'Public'], ['unlisted', 'Link only'], ['private', 'Private']].map(([k, n]) => `<button type="button" class="btn ghost sm" data-qvis="${k}" aria-pressed="${a.visibility === k}">${n}</button>`).join('')}</div>`);
  $$('[data-qvis]', form).forEach(b => b.onclick = () => { const r = $(`[name=visibility][value="${b.dataset.qvis}"]`, form); if (r) r.checked = true; $$('[data-qvis]', form).forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
  // changing section to one with a default visibility? don't override silently.
  if (window.L){
    const map = L.map($('[data-pinmap]', form), {scrollWheelZoom: false, worldCopyJump: true}).setView([30, 10], 1);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 18, attribution: '© OpenStreetMap'}).addTo(map);
    let mk = null;
    const setPin = (lat, lng, view) => { $('[name=pin_lat]', form).value = lat.toFixed(5); $('[name=pin_lng]', form).value = lng.toFixed(5); if (mk) mk.setLatLng([lat, lng]); else mk = L.marker([lat, lng]).addTo(map); if (view) map.setView([lat, lng], Math.max(map.getZoom(), 4)); };
    if (a.pin_lat != null) setPin(+a.pin_lat, +a.pin_lng, true);
    map.on('click', e => setPin(e.latlng.lat, e.latlng.lng));
  }
}

/* ======================= Library: clip badges + section in photo edit ======================= */
function badgeLibrary(){
  const db = $('#dbody'); if (!db) return;
  $$('.lt', db).forEach(t => { const p = D.P(t.dataset.id); if (p && isVid(p) && !$('.lt-v', t)) $('.lt-img', t).insertAdjacentHTML('beforeend', `<span class="lt-v mono">▶ ${DC.dur(p.duration_s) || 'Clip'}</span>`); });
}

/* hook tab dispatch: dashboard's tab() looks up DCX at call time */
window.DCX = {journalTab, sectionsTab};
// wrap albumsTab/settingsTab through S? dashboard tab() uses local functions, not D.albumsTab. So patch via MutationObserver on tab content.
const body = $('#dash');
new MutationObserver(() => {
  if ($('[data-af]')) enhanceAlbumEdit();
  if ($('.alist') && $('[data-new]') && !$('[data-asec]')) enhanceAlbumList();
  badgeLibrary();
  if ($$('h2', $('#dbody') || body).some(h => /of about 1 GB used/.test(h.textContent)) && !$('.stor-split')) enhanceStorage();
}).observe(body, {childList: true, subtree: true});

function enhanceAlbumList(){
  const el = $('#dbody'); const top = $('.lib-top', el); if (!top) return;
  const f = S.albumSecFilter || '';
  top.insertAdjacentHTML('beforeend', `<label class="asec-f"><span class="sr">Section</span><select data-asec>${opt('', 'All sections', !f)}${S.sections.map(s => opt(s.id, s.title, f === s.id)).join('')}</select></label>`);
  const apply = () => $$('.arow', el).forEach(row => { const a = S.albums.find(x => x.id === row.dataset.id); if (!a) return; row.hidden = !!S.albumSecFilter && a.section_id !== S.albumSecFilter;
    const small = $('small.mono', row); if (small && !$('.asec-tag', row)) small.insertAdjacentHTML('beforeend', ` · <span class="asec-tag">${esc(secName(a.section_id))}</span>`); });
  $('[data-asec]', el).onchange = e => { S.albumSecFilter = e.target.value; apply(); };
  apply();
}
async function storageBytes(){
  try { const r = await sb.rpc('storage_usage'); if (!r.error && r.data) return r.data; } catch(e){}
  return null;
}
function enhanceStorage(){
  const el = $('#dbody');
  const vids = S.photos.filter(isVid), vb = vids.reduce((s, p) => s + (+p.bytes_total || 0), 0);
  const pics = S.photos.filter(p => !isVid(p)), pb = pics.reduce((s, p) => s + (+p.bytes_total || 0), 0);
  const h2 = $$('h2', el).find(h => /of about 1 GB used/.test(h.textContent)); if (!h2) return;
  h2.insertAdjacentHTML('afterend', `<ul class="stor-split mono"><li><span>Photos (${pics.length})</span><b>${(pb / 1048576).toFixed(1)} MB</b></li><li><span>Video clips (${vids.length})</span><b>${(vb / 1048576).toFixed(1)} MB</b></li></ul>`);
  storageBytes().then(rows => { if (!rows) return; const tot = rows.reduce((s, r) => s + (+r.bytes || 0), 0); h2.textContent = `${(tot / 1048576).toFixed(0)} MB of about 1 GB used`; const bar = h2.parentElement.querySelector('.pbar i'); if (bar) bar.style.width = Math.min(100, tot / 1024 ** 3 * 100).toFixed(1) + '%';
    const extra = tot - pb - vb; if (extra > 1024 * 50) $('.stor-split', el).insertAdjacentHTML('beforeend', `<li><span>Album previews &amp; other files</span><b>${(extra / 1048576).toFixed(1)} MB</b></li>`); });
}
})();
