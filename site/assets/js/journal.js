/* Journal: list of blog posts with a section filter (journal.html) and a single post (post.html) */
(async function(){
'use strict';
const {$, $$, esc, url, fdate, data, isVid} = DC;
const qs = new URLSearchParams(location.search);

function postCard(p, sections, byId){
  const c = byId.get(p.cover_photo_id), s = sections.find(x => x.id === p.section_id);
  return `<a class="jcard" href="post.html?p=${encodeURIComponent(p.slug)}"><span class="jc-img">${c ? `<img src="${url(c.path_thumb)}" alt="" loading="lazy">` : '<span class="jc-lines" aria-hidden="true"></span>'}${p.is_sample ? '<span class="tag-sample">Sample</span>' : ''}</span>
<span class="jc-body"><span class="mono jc-date">${esc(fdate(p.posted_on))}${s ? ' · ' + esc(s.title) : ''}${p.status !== 'published' ? ' · ' + esc(p.status) : ''}</span><b>${esc(p.title || 'Untitled')}</b>${p.excerpt ? `<span class="jc-ex">${esc(p.excerpt)}</span>` : ''}<span class="jc-more mono">Read the entry ▸</span></span></a>`;
}

if ($('[data-jlist]')){
  const [sections, posts, photos] = await Promise.all([data.sections(), data.posts().catch(() => []), data.photos()]);
  const byId = new Map(photos.map(p => [p.id, p]));
  let cur = qs.get('s') || '';
  const jf = $('[data-jf]'), jl = $('[data-jlist]');
  function draw(){
    jf.innerHTML = `<button class="chip" data-s="" aria-pressed="${!cur}">All posts</button>` + sections.map(s => `<button class="chip" data-s="${esc(s.slug)}" aria-pressed="${cur === s.slug}">${esc(s.title)}</button>`).join('');
    const sec = sections.find(s => s.slug === cur);
    const list = posts.filter(p => !sec || p.section_id === sec.id).sort((a, b) => String(b.posted_on).localeCompare(String(a.posted_on)));
    jl.innerHTML = list.length ? list.map(p => postCard(p, sections, byId)).join('') : `<div class="empty"><p>No journal entries${sec ? ' in ' + esc(sec.title) : ''} yet.</p></div>`;
  }
  jf.onclick = e => { const b = e.target.closest('.chip'); if (!b) return; cur = b.dataset.s; const u = new URL(location.href); cur ? u.searchParams.set('s', cur) : u.searchParams.delete('s'); history.replaceState(null, '', u); draw(); };
  draw();
}

if ($('#post')){
  const root = $('#post');
  const tok = qs.get('t'), slug = qs.get('p'), preview = qs.get('preview');
  let post = null;
  if (tok){ try { post = await DC.rest('rpc/post_by_token', {method: 'POST', body: {tok}}); } catch(e){} }
  else if (slug) post = await data.post(slug).catch(() => null);
  if (!post){ root.innerHTML = `<div class="wrap post-head" style="padding-top:60px"><p class="kicker mono">Journal</p><h1>This page isn't in the journal.</h1><p class="lede">The post may be private, a draft, or removed.</p><p><a class="btn sign" href="journal.html">Back to the journal ▸</a></p></div>`; return; }
  const [sections, photos, albums, parks, trips] = await Promise.all([data.sections(), data.photos(), data.albums(), data.parks(), data.trips().catch(() => [])]);
  const byId = new Map(photos.map(p => [p.id, p]));
  const sec = sections.find(s => s.id === post.section_id);
  const cover = byId.get(post.cover_photo_id);
  document.title = `${post.title || 'Journal post'} · Dale Campion`;
  const statusNote = post.status === 'published' ? '' : `<div class="post-banner mono">${post.status === 'draft' ? 'Draft · only you can see this' : post.status === 'unlisted' ? 'Unlisted · only people with the secret link can see this' : 'Private · only you can see this'}</div>`;
  const rel = [];
  const al = albums.find(a => a.id === post.album_id); if (al) rel.push(`<a class="chip" href="album.html?a=${encodeURIComponent(al.slug)}">Album: ${esc(al.title)}</a>`);
  const pk = parks.find(k => k.id === post.park_id); if (pk) rel.push(`<a class="chip" href="park.html?p=${encodeURIComponent(pk.code)}">Park: ${esc(pk.name)}</a>`);
  const tr = trips.find(t => t.id === post.trip_id); if (tr && tr.visibility === 'public') rel.push(`<a class="chip" href="trips.html?trip=${tr.id}">Trip: ${esc(tr.title)}</a>`);
  if (post.ride_id) rel.push(`<a class="chip" href="ride-${encodeURIComponent(post.ride_id)}.html">Ride: ${esc(post.ride_id.replace(/-/g, ' '))}</a>`);
  if (post.custom_ride_id) rel.push(`<a class="chip" href="ride.html?c=${encodeURIComponent(post.custom_ride_id)}">Dale's ride ▸</a>`);
  root.innerHTML = `<header class="post-hero"><div class="post-head">
<p class="post-meta"><a href="journal.html">Journal</a>${sec ? `<span>›</span><a href="section.html?s=${encodeURIComponent(sec.slug)}">${esc(sec.title)}</a>` : ''}<span>·</span><time datetime="${esc(post.posted_on)}">${esc(fdate(post.posted_on))}</time>${post.is_sample ? '<span class="tag-sample" style="position:static">Sample</span>' : ''}</p>
<h1>${esc(post.title || 'Untitled')}</h1>${post.excerpt ? `<p class="lede">${esc(post.excerpt)}</p>` : ''}</div>${statusNote}
${cover ? `<div class="post-cover">${isVid(cover) ? `<video controls playsinline preload="metadata" poster="${url(cover.path_display || cover.path_thumb)}" src="${url(cover.path_video)}"></video>` : `<img src="${url(cover.path_display)}" alt="${esc(cover.title || post.title)}" fetchpriority="high">`}</div>` : ''}</header>
<div class="post-body">${DC.clean(post.body_html)}</div>
${rel.length ? `<div class="post-links" aria-label="Related">${rel.join('')}</div>` : ''}
<div class="post-links"><button class="btn sign sm" data-share>Share this post</button><a class="btn ghost sm" href="journal.html${sec ? '?s=' + encodeURIComponent(sec.slug) : ''}">More from the journal ▸</a></div>`;
  const body = $('.post-body', root);
  DC.resolveMedia(body, photos);
  // inline photos open in the lightbox; inline videos get controls (never autoplay with sound)
  $$('img', body).forEach((im, k) => { im.loading = 'lazy'; im.style.cursor = 'zoom-in'; im.onclick = () => { const list = $$('img', body).map(x => ({path_display: x.getAttribute('src'), path_thumb: x.getAttribute('src'), title: x.alt || ''})); DC.lightbox(list, k, {}); }; });
  $('[data-share]', root).onclick = () => DC.share({title: post.title, text: post.title + ' · Dale Campion journal'});
  // JSON-LD
  const ld = document.createElement('script'); ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({'@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, datePublished: post.posted_on, author: {'@type': 'Person', name: 'Dale Campion'}, image: cover ? url(cover.path_display) : undefined});
  document.head.appendChild(ld);
}
})().catch(e => console.error(e));
