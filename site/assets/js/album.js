(async function(){
'use strict';
const {$, $$, esc, url, data, fdate} = DC;
const qs = new URLSearchParams(location.search);
const slug = qs.get('a'), tok = qs.get('t');
const parks = await data.parks();
let res = null;
try { res = tok ? await data.albumByToken(tok) : slug ? await data.album(slug) : null; } catch(e){ console.warn(e); }
if (!res || !res.album){
  $('[data-a=title]').textContent = 'This trail is closed';
  $('[data-a=subtitle]').textContent = 'That album is private, was renamed, or never existed. Head back to the trailheads.';
  $('.share-row').innerHTML = '<a class="btn sign" href="albums.html">All albums ▸</a>';
  $('.tools').hidden = true; return;
}
const {album: a, photos} = res;
document.title = a.title + ' · Dale Campion';
const cover = photos.find(p => p.id === a.cover_photo_id) || photos[0];
const park = parks.find(k => k.id === a.park_id);
$('[data-a=title]').textContent = a.title;
$('[data-a=subtitle]').textContent = a.subtitle || '';
$('[data-a=meta]').textContent = ['Trailhead', DC.frange(a.start_date, a.end_date), photos.length + ' frames', a.is_sample ? 'Sample album' : '', a.visibility === 'unlisted' ? 'Unlisted · link only' : ''].filter(Boolean).join(' · ');
if (cover){ $('.amount .mount-win').innerHTML = `<img src="${url(cover.path_display)}" alt="${esc(cover.title || a.title)}" fetchpriority="high">`; $('.amount .mount-label').innerHTML = `<span class="hand">${esc(a.title)}</span><span class="no">${esc(fdate(a.start_date || cover.taken_at, 'short').toUpperCase())}</span>`; $('.amount').style.cursor = 'zoom-in'; $('.amount').onclick = () => DC.lightbox(photos, Math.max(0, photos.indexOf(cover)), opts); }
if (park){ const pl = $('[data-a=park]'); pl.hidden = false; pl.href = 'park.html?p=' + encodeURIComponent(park.code); $('span', pl).textContent = park.name; }
const shareLink = tok ? location.href.split('#')[0] : DC.C.siteUrl + 'a/' + encodeURIComponent(a.slug) + '/';
const opts = {parks, album: a, allowDownload: a.allow_download, link: p => { const u = new URL(location.href); u.searchParams.set('photo', p.id); return u.toString(); }};
$$('[data-share]').forEach(b => b.onclick = () => {
  const k = b.dataset.share;
  if (k === 'native') DC.share({title: a.title, text: a.title + ' · photos by Dale Campion', link: shareLink});
  if (k === 'copy') DC.copy(shareLink);
  if (k === 'postcard' && cover) DC.postcard(cover, {parks, title: park ? (park.short_name || park.name) : a.title.split(/[:·]/)[0].trim()});
});
const el = $('#view');
$('[data-count]').textContent = `${photos.length} frames`;
DC.viewTabs(document, ['story', 'grid', 'show', 'map', 'timeline'], 'story', v => DC.render(v, el, photos, opts));
const deep = qs.get('photo'); if (deep){ const i = photos.findIndex(p => p.id === deep); if (i >= 0) DC.lightbox(photos, i, opts); }
if (!tok) DC.albumCards($('[data-albums]'), {limit: 3, exclude: a.slug}); else $('[data-albums]').closest('.sec').hidden = true;
})();
