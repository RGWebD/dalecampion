(async function(){
'use strict';
const {$, $$, esc, data, fdate} = DC;
const code = new URLSearchParams(location.search).get('p');
const [parks, visits, photos] = await Promise.all([data.parks(), data.visits(), data.photos()]);
const park = parks.find(p => p.code === code);
if (!park){ $('[data-p=name]').textContent = 'Park not found'; $('[data-p=visits]').textContent = 'That park is not on the roadmap.'; $('.tools').hidden = true; return; }
document.title = park.name + ' · Dale Campion';
const vs = visits.filter(v => v.park_id === park.id);
const ph = photos.filter(p => p.park_id === park.id);
$('[data-p=name]').textContent = park.name;
$('[data-p=meta]').textContent = ['Park passport', park.kind === 'national' ? 'National park' : park.kind === 'state' ? 'State park' : 'Park', park.states].filter(Boolean).join(' · ');
$('[data-p=stamp]').innerHTML = DC.stamp(park, vs[0] && vs[0].visited_on, {big: true});
if (!vs.length) $('[data-p=stamp]').style.color = 'rgba(243,234,215,.25)';
$('[data-p=visits]').textContent = vs.length ? (vs.length === 1 ? `Stamped ${fdate(vs[0].visited_on)}.` : `Visited ${vs.length} times: ${vs.map(v => fdate(v.visited_on)).join(', ')}.`) + ` ${ph.length} photo${ph.length === 1 ? '' : 's'} from here.` : 'Not stamped yet. Still on the list.';
const lk = DC.parkLinks(park);
$('[data-p=links]').innerHTML = `${lk.site ? `<a class="btn ghost sm" href="${esc(lk.site)}" target="_blank" rel="noopener">Official park website ↗</a>` : ''}<a class="btn ghost sm" href="${esc(lk.maps)}" target="_blank" rel="noopener">Google Maps ↗</a><a class="btn ghost sm" href="trips.html?add=${encodeURIComponent(park.code)}">+ Add to a trip</a>`;
const note = vs.map(v => v.note).filter(Boolean).join(' ');
$('[data-p=note]').textContent = note; if (vs.some(v => v.is_sample)) $('[data-p=meta]').textContent += ' · Sample check-off';
$$('[data-share]').forEach(b => b.onclick = () => b.dataset.share === 'copy' ? DC.copy(location.href) : DC.share({title: park.name, text: park.name + ' · photos by Dale Campion', link: location.href}));
$('[data-count]').textContent = `${ph.length} frames`;
DC.viewTabs(document, ['grid', 'show', 'map', 'timeline'], 'grid', v => DC.render(v, $('#view'), ph, {parks, empty: 'No photos from this park yet.'}));
DC.albumCards($('[data-albums]'), {parkId: park.id});
})();
