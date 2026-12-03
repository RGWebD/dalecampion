/* Road atlas: Dale's log editor (log a ride / wishlist) and photo picker. Loaded after moto.js. */
(function(){
'use strict';
const {$, $$, esc, toast, modal} = DC; const M = window.MOTO;
let photosP = null;
function myPhotos(sb){ return photosP || (photosP = sb.from('photos').select('id,path_thumb,path_display,title,caption,taken_at,place').order('taken_at', {ascending: false, nullsFirst: false}).limit(600).then(r => r.data || [])); }
/* photo picker: chosen = {ids:Set, uploads:[]} */
function picker(root, sb, chosen){
  root.innerHTML = `<p class="mono pp-h">Photos</p><div class="pp-sel" data-pp-sel></div><div class="pp-acts"><button type="button" class="btn ghost sm" data-pp-albums>▦ Pick from my albums</button><label class="btn ghost sm pp-up">⇪ Upload new<input type="file" accept="image/*" multiple data-pp-file hidden></label></div><div class="pp-grid" data-pp-grid hidden></div>`;
  const draw = async () => { const ps = await myPhotos(sb); const pm = new Map(ps.map(p => [p.id, p]));
    $('[data-pp-sel]', root).innerHTML = [...chosen.ids].filter(id => pm.has(id)).map(id => `<button type="button" class="pp-t" data-rm-id="${id}" aria-label="Remove photo"><img src="${DC.url(pm.get(id).path_thumb)}" alt=""><b aria-hidden="true">✕</b></button>`).join('') + chosen.uploads.map((u, i) => `<button type="button" class="pp-t" data-rm-up="${i}" aria-label="Remove photo"><img src="${M.MEDIA + u.t}" alt=""><b aria-hidden="true">✕</b></button>`).join('') || '<span class="mono small">No photos yet.</span>'; };
  draw();
  root.addEventListener('click', async e => {
    const a = e.target.closest('[data-rm-id]'), u = e.target.closest('[data-rm-up]'), pk = e.target.closest('[data-pick]');
    if (a){ chosen.ids.delete(a.dataset.rmId); draw(); }
    if (u){ chosen.uploads.splice(+u.dataset.rmUp, 1); draw(); }
    if (pk){ const id = pk.dataset.pick; chosen.ids.has(id) ? chosen.ids.delete(id) : chosen.ids.add(id); pk.setAttribute('aria-pressed', chosen.ids.has(id)); draw(); }
    if (e.target.closest('[data-pp-albums]')){ const g = $('[data-pp-grid]', root); g.hidden = !g.hidden; if (!g.hidden){ g.innerHTML = '<p class="mono">Loading photos…</p>'; const ps = await myPhotos(sb); g.innerHTML = ps.length ? ps.map(p => `<button type="button" class="pp-g" data-pick="${p.id}" aria-pressed="${chosen.ids.has(p.id)}" title="${esc(p.title || p.place || '')}"><img src="${DC.url(p.path_thumb)}" alt="${esc(p.title || 'Photo')}" loading="lazy"></button>`).join('') : '<p class="mono">No photos in the albums yet.</p>'; } }
  });
  $('[data-pp-file]', root).addEventListener('change', async e => { const fs = [...e.target.files]; e.target.value = ''; for (const f of fs){ try { toast('Uploading ' + f.name + '…'); chosen.uploads.push(await M.upload(sb, f)); draw(); } catch(err){ toast('Upload failed: ' + (err.message || err)); } } });
}
function stars(n){ return [1,2,3,4,5].map(i => `<label><input type="radio" name="rating" value="${i}"${n === i ? ' checked' : ''}><span aria-hidden="true">★</span><span class="sr">${i} stars</span></label>`).join(''); }
/* log a researched ride: entry = existing row or null */
function logModal(S, ride, entry, {status = 'ridden', onSaved} = {}){
  const x = entry || {status, visibility: 'private', photo_ids: [], uploads: []}; const today = new Date().toISOString().slice(0, 10);
  const chosen = {ids: new Set(x.photo_ids || []), uploads: (x.uploads || []).slice()};
  const m = modal(`<form class="lgf" data-lgf><p class="kicker mono">Saddlebag notebook</p><h2>${esc(ride.name)}</h2>
<fieldset class="seg"><legend class="sr">Status</legend><label><input type="radio" name="status" value="ridden"${x.status === 'ridden' ? ' checked' : ''}><span>Ridden it</span></label><label><input type="radio" name="status" value="wishlist"${x.status === 'wishlist' ? ' checked' : ''}><span>Wishlist</span></label></fieldset>
<div class="two" data-rid><label><span class="mono">Date ridden</span><input type="date" name="ridden_on" max="${today}" value="${esc(x.ridden_on || '')}"></label><label><span class="mono">Bike</span><input name="bike" maxlength="120" value="${esc(x.bike || '')}" list="bikes" placeholder="e.g. Road King"></label></div>
<fieldset class="stars" data-rid><legend class="mono">Rating</legend>${stars(x.rating)}</fieldset>
<label><span class="mono">Notes</span><textarea name="notes" rows="4" maxlength="5000" placeholder="Weather, road surface, where you stopped…">${esc(x.notes || '')}</textarea></label>
<div class="phpick" data-pp data-rid></div>
<label class="tgl"><input type="checkbox" name="public"${x.visibility === 'public' ? ' checked' : ''}><span>Show this on the public site</span></label>
<div class="b-acts"><button class="btn sign" type="submit">Save</button>${entry ? '<button type="button" class="btn ghost danger" data-del>Delete</button>' : ''}</div></form>`, {label: 'Log ' + ride.name});
  const f = $('[data-lgf]', m.el); picker($('[data-pp]', f), S.sb, chosen);
  const sync = () => { const r = f.status.value === 'ridden'; $$('[data-rid]', f).forEach(el => el.hidden = !r); }; sync(); f.addEventListener('change', sync);
  f.onsubmit = async e => { e.preventDefault(); const fd = new FormData(f); const rid = fd.get('status') === 'ridden';
    const row = {ride_id: ride.id, status: fd.get('status'), ridden_on: rid ? (fd.get('ridden_on') || null) : null, bike: rid ? (fd.get('bike') || '').trim() || null : null, notes: (fd.get('notes') || '').trim() || null, rating: rid && fd.get('rating') ? +fd.get('rating') : null, photo_ids: rid ? [...chosen.ids] : [], uploads: rid ? chosen.uploads : [], visibility: fd.get('public') ? 'public' : 'private', updated_at: new Date().toISOString()};
    const q = entry ? S.sb.from('ride_log').update(row).eq('id', entry.id).select() : S.sb.from('ride_log').insert(row).select();
    const {data, error} = await q; if (error){ toast('Could not save: ' + error.message); return; }
    m.close(); toast(rid ? 'Logged. Patch earned.' : 'Added to the wishlist.'); onSaved && onSaved(data[0]); };
  const d = $('[data-del]', f); if (d) d.onclick = async () => { if (!confirm('Delete this log entry?')) return; const {error} = await S.sb.from('ride_log').delete().eq('id', entry.id); if (error){ toast('Could not delete: ' + error.message); return; } m.close(); toast('Deleted.'); onSaved && onSaved(null); };
}
async function bikes(S, log, mine){ const dl = document.getElementById('bikes'); if (!dl) return; const b = new Set([...log, ...mine].map(x => x.bike).filter(Boolean)); dl.innerHTML = [...b].map(x => `<option value="${esc(x)}">`).join(''); }
Object.assign(M, {picker, logModal, myPhotos, bikes, stars});
})();
