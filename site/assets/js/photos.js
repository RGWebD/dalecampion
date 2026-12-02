(async function(){
'use strict';
const {$, $$, esc, data} = DC;
const [photos, parks] = await Promise.all([data.photos(), data.parks()]);
const qs = new URLSearchParams(location.search);
const f = {tag: qs.get('tag') || '', park: qs.get('park') || '', state: qs.get('state') || '', q: '', fav: false};
/* filter chips: favorites + most-used tags (trail blazes) */
const counts = {}; photos.forEach(p => (p.tags || []).forEach(t => { if (t !== 'sample') counts[t] = (counts[t] || 0) + 1; }));
const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[0]);
if (f.tag && !top.includes(f.tag)) top.unshift(f.tag);
const chips = $('[data-chips]');
chips.innerHTML = `<button class="chip" data-t="" aria-pressed="${!f.tag && !f.fav}">All</button><button class="chip" data-t="*fav" aria-pressed="false" style="--b:var(--gold)">★ Favorites</button>` + top.map(t => `<button class="chip" data-t="${esc(t)}" aria-pressed="${t === f.tag}" style="--b:${DC.blaze(t)}">${esc(t)}</button>`).join('');
chips.onclick = e => { const b = e.target.closest('.chip'); if (!b) return; const t = b.dataset.t; f.fav = t === '*fav'; f.tag = f.fav ? '' : t; $$('.chip', chips).forEach(c => c.setAttribute('aria-pressed', String(c === b))); go(); };
const ps = $('[data-f=park]'), ss = $('[data-f=state]');
const usedParks = parks.filter(k => photos.some(p => p.park_id === k.id));
ps.innerHTML += usedParks.map(k => `<option value="${esc(k.code)}">${esc(k.name)}</option>`).join(''); ps.value = f.park;
const states = [...new Set(photos.map(p => p.state).filter(Boolean))].sort();
ss.innerHTML += states.map(s => `<option>${esc(s)}</option>`).join(''); ss.value = f.state;
ps.onchange = () => { f.park = ps.value; go(); }; ss.onchange = () => { f.state = ss.value; go(); };
let qt; $('[data-f=q]').oninput = e => { clearTimeout(qt); qt = setTimeout(() => { f.q = e.target.value.trim().toLowerCase(); go(); }, 200); };
function filtered(){
  const pk = f.park && parks.find(k => k.code === f.park);
  return photos.filter(p => (!f.tag || (p.tags || []).includes(f.tag)) && (!f.fav || p.favorite) && (!pk || p.park_id === pk.id) && (!f.state || p.state === f.state)
    && (!f.q || [p.title, p.caption, p.story, p.place].join(' ').toLowerCase().includes(f.q)));
}
const el = $('#view'); let view = 'grid';
function go(v){ if (v) view = v; const list = filtered(); $('[data-count]').textContent = `${list.length} of ${photos.length} frames`; DC.render(view, el, list, {parks, empty: 'No photos match those filters.'}); }
DC.viewTabs(document, ['grid', 'show', 'map', 'timeline'], 'grid', v => go(v));
const deep = qs.get('photo'); if (deep){ const i = photos.findIndex(p => p.id === deep); if (i >= 0) DC.lightbox(photos, i, {parks}); }
})();
