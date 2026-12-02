(async function(){
'use strict';
const {$, $$, esc, url, data, fdate, RM} = DC;
const [site, photos, albums, ap, parks, visits] = await Promise.all([data.site(), data.photos(), data.albums(), data.albumPhotos(), data.parks(), data.visits()]).catch(e => { console.warn(e); return [{},[],[],[],[],[]]; });
if (site.tagline) $$('[data-site=tagline]').forEach(e => e.textContent = site.tagline);
const byId = new Map(photos.map(p => [p.id, p]));
const visited = new Map(); visits.forEach(v => { if (!visited.has(v.park_id)) visited.set(v.park_id, v); });
const nat = parks.filter(p => p.kind === 'national'), natV = nat.filter(p => visited.has(p.id));

/* hero slide stack */
let pick = (site.hero_photo_ids || []).map(id => byId.get(id)).filter(Boolean);
if (pick.length < 3){
  const covers = albums.map(a => byId.get(a.cover_photo_id)).filter(Boolean);
  const favs = photos.filter(p => p.favorite);
  pick = [...new Map([...pick, ...covers, ...favs, ...photos].filter(p => (p.width||4) >= (p.height||3)).map(p => [p.id, p])).values()].slice(0, 7);
}
const stack = $('.slide-stack'), tray = $('.tray'), label = $('.slide-label');
if (pick.length){
  stack.innerHTML = pick.map((p, i) => `<figure class="mount" data-d="${Math.min(i, 3) === i ? i : 'x'}" aria-hidden="${i ? 'true' : 'false'}"><div class="mount-win"><img src="${url(p.path_display)}" alt="${esc(p.title || 'Photo')}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"></div><figcaption class="mount-label"><span class="hand">${esc(p.title || p.place || 'On the trail')}</span><span class="no">No. ${String(i + 1).padStart(2, '0')} · ${esc(fdate(p.taken_at, 'short').toUpperCase())}</span></figcaption></figure>`).join('');
  tray.innerHTML = pick.map((p, i) => `<button aria-label="Slide ${i + 1}: ${esc(p.title || 'photo')}" aria-current="${i === 0}"><img src="${url(p.path_thumb)}" alt="" loading="lazy"></button>`).join('');
  const mounts = $$('.mount', stack), tb = $$('button', tray);
  setTimeout(() => $$('img[loading=lazy]', stack).forEach(i => i.loading = 'eager'), 1200);
  let cur = 0, paused = RM, timer;
  function set(n, dir = 1){
    const prev = cur; cur = (n + pick.length) % pick.length;
    if (!RM && dir > 0 && prev !== cur){ const f = mounts[prev]; f.classList.add('fly'); setTimeout(() => f.classList.remove('fly'), 700); }
    mounts.forEach((m, i) => { const d = (i - cur + pick.length) % pick.length; m.dataset.d = d <= 3 ? d : 'x'; m.setAttribute('aria-hidden', String(d !== 0)); if (d === 0){ const img = $('img', m); img.loading = 'eager'; img.style.animation = 'none'; img.offsetWidth; img.style.animation = ''; } });
    tb.forEach((b, i) => b.setAttribute('aria-current', String(i === cur)));
    const p = pick[cur]; label.textContent = `Slide ${cur + 1} of ${pick.length} · ${p.title || ''}${p.place ? ' · ' + p.place : ''}`;
    sched();
  }
  function sched(){ clearTimeout(timer); if (!paused && !document.hidden) timer = setTimeout(() => set(cur + 1), 5200); }
  $('[data-s=next]').onclick = () => set(cur + 1); $('[data-s=prev]').onclick = () => set(cur - 1, -1);
  const pb = $('[data-s=pause]'); const setPB = () => { pb.textContent = paused ? '▶' : '❚❚'; pb.setAttribute('aria-label', paused ? 'Play slides' : 'Pause slides'); };
  pb.onclick = () => { paused = !paused; setPB(); sched(); }; setPB();
  tb.forEach((b, i) => b.onclick = () => set(i, i > cur ? 1 : -1));
  const reg = $('.slides'); let hov = false;
  reg.addEventListener('mouseenter', () => { hov = true; clearTimeout(timer); }); reg.addEventListener('mouseleave', () => { hov = false; sched(); });
  reg.addEventListener('focusin', () => clearTimeout(timer));
  document.addEventListener('visibilitychange', sched);
  stack.addEventListener('click', () => DC.lightbox(pick, cur, {parks}));
  stack.style.cursor = 'zoom-in';
  set(0);
} else stack.innerHTML = '<figure class="mount"><div class="mount-win"></div><figcaption class="mount-label"><span class="hand">The first slide goes here</span></figcaption></figure>';

/* register chip + ticker */
$('[data-stat=chip]').textContent = `Trail register: ${photos.length} frames · ${natV.length} of ${nat.length} national parks stamped`;
const tk = $('.ticker-in');
const names = parks.filter(p => p.kind === 'national').map(p => `<span class="${visited.has(p.id) ? 'v' : ''}">${esc(p.short_name || p.name)}</span>`).join('');
tk.innerHTML = names + names;

/* odometers */
const states = new Set(); photos.forEach(p => p.state && states.add(p.state.trim().toUpperCase()));
parks.filter(p => visited.has(p.id)).forEach(p => (p.states || '').split(',').forEach(s => s.trim() && states.add(s.trim())));
const vals = {photos: photos.length, albums: albums.length, parks: natV.length, states: states.size};
$$('.odo').forEach(o => DC.whenSeen(o, () => DC.odo($('.odo-n', o), vals[o.dataset.k])));

/* albums */
DC.albumCards($('[data-albums]'), {limit: 6});

/* passport teaser */
const pct = nat.length ? natV.length / nat.length * 100 : 0;
DC.whenSeen($('.pass'), () => $$('.pbar i').forEach(i => i.parentNode.style.setProperty('--pp', pct.toFixed(1) + '%')));
$('[data-stat=pcount]').textContent = `${natV.length} of ${nat.length} stamped · ${nat.length - natV.length} to go`;
const sr = $('[data-stamps]');
const order = [...parks.filter(p => visited.has(p.id)).sort((a, b) => visited.get(b.id).visited_on < visited.get(a.id).visited_on ? -1 : 1), ...nat.filter(p => !visited.has(p.id))].slice(0, 8);
sr.innerHTML = order.map(p => { const v = visited.get(p.id); return `<a class="stamp${v ? '' : ' off'}" href="park.html?p=${esc(p.code)}" style="--rot:${(DC.hash(p.code) % 17) - 8}deg">${DC.stamp(p, v && v.visited_on)}<span class="slbl">${esc(p.short_name || p.name)}</span></a>`; }).join('');

/* field note */
const notes = photos.filter(p => (p.story || p.caption) && p.title);
if (notes.length){
  const p = notes[Math.floor(Math.random() * notes.length)]; const fn = $('.fieldnote');
  $('.fn-photo', fn).innerHTML = `<figure class="mount"><div class="mount-win"><img src="${url(p.path_display)}" alt="${esc(p.title)}" loading="lazy"></div><figcaption class="mount-label"><span class="hand">${esc(p.title)}</span><span class="no">${esc(fdate(p.taken_at, 'short').toUpperCase())}</span></figcaption></figure>`;
  $('.fn-text', fn).textContent = p.story || p.caption;
  const pk = parks.find(k => k.id === p.park_id);
  $('.fn-meta', fn).textContent = ['From the field notes', pk && pk.name, fdate(p.taken_at)].filter(Boolean).join(' · ');
  fn.hidden = false;
}
})();
