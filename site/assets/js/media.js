/* Video clips: muted hover previews, clip cards, section links in the nav, HTML sanitizer for blog posts */
(function(){
'use strict';
const {$, $$, esc, url, isVid} = DC;
const RM = DC.RM;

/* ---- hover preview (desktop pointers only): muted loop, stops on leave ---- */
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !RM){
  let cur = null;
  const find = el => el.closest && el.closest('[data-vid]:not([data-vid=""])');
  function stop(){ if (!cur) return; const v = cur.__pv; if (v){ v.pause(); v.remove(); } cur.classList.remove('previewing'); cur.__pv = null; cur = null; }
  document.addEventListener('pointerover', e => {
    const t = find(e.target); if (!t || t === cur || t.closest('.lbx,.show')) return;
    stop(); cur = t;
    const v = document.createElement('video'); v.className = 'vprev'; v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('aria-hidden', 'true');
    v.src = url(t.dataset.vid); (t.querySelector('.clip-win') || t).appendChild(v); t.__pv = v;
    v.play().then(() => t.classList.add('previewing')).catch(() => {});
  });
  document.addEventListener('pointerout', e => { const t = find(e.target); if (t && cur === t && !(e.relatedTarget && t.contains(e.relatedTarget))) stop(); });
}

/* ---- clip card (for section pages, rides, journal) ---- */
function clipCard(p, opts={}){
  return `<button class="clip" data-vid="${esc(p.path_video || '')}" data-id="${p.id}" aria-label="Play video clip: ${esc(p.title || 'video')}">
<span class="clip-film" aria-hidden="true"></span>
<span class="clip-win">${p.path_thumb ? `<img src="${url(p.path_thumb)}" alt="" loading="lazy">` : ''}${DC.PLAY}<span class="vbadge mono">▶ ${DC.dur(p.duration_s) || 'Clip'}</span></span>
<span class="clip-lab"><b>${esc(p.title || 'Video clip')}</b><small class="mono">${esc([DC.fdate(p.taken_at, 'short'), p.place].filter(Boolean).join(' · '))}</small></span></button>`;
}

/* ---- sections dropdown: extra sections Dale adds, open/close ---- */
function navdrop(){
  $$('[data-navdrop]').forEach(d => {
    const b = $('.navdrop-b', d), m = $('.navdrop-m', d);
    const set = o => { b.setAttribute('aria-expanded', String(o)); m.hidden = !o; };
    b.onclick = e => { e.stopPropagation(); set(m.hidden); };
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden){ set(false); b.focus(); } });
  });
  document.addEventListener('click', e => { $$('[data-navdrop]').forEach(d => { if (!d.contains(e.target)){ $('.navdrop-b', d).setAttribute('aria-expanded','false'); $('.navdrop-m', d).hidden = true; } }); });
  DC.data.sections().then(secs => {
    const extra = secs.filter(s => !s.is_builtin);
    if (!extra.length) return;
    $$('.navdrop-m').forEach(m => { const j = $('.navdrop-j', m); extra.forEach(s => j.insertAdjacentHTML('beforebegin', `<a href="section.html?s=${encodeURIComponent(s.slug)}" data-sec="${esc(s.slug)}"><i class="si si-${esc(s.theme)}" aria-hidden="true"></i><span><b>${esc(s.title)}</b><small>${esc(s.tagline || 'Section')}</small></span></a>`)); });
  }).catch(() => {});
}

/* ---- sanitize blog HTML (whitelist) ---- */
const OK_TAGS = new Set(['P','H2','H3','H4','STRONG','B','EM','I','U','S','A','BLOCKQUOTE','UL','OL','LI','BR','FIGURE','FIGCAPTION','IMG','VIDEO','HR','SPAN','DIV']);
function safeHref(h){ h = (h || '').trim(); return /^(https?:|mailto:|tel:|#|\/|[a-z0-9_.-]+\.html|\?)/i.test(h) && !/^javascript:/i.test(h) ? h : ''; }
function clean(html){
  const doc = new DOMParser().parseFromString('<div>' + (html || '') + '</div>', 'text/html');
  const root = doc.body.firstChild;
  (function walk(n){
    [...n.childNodes].forEach(c => {
      if (c.nodeType === 8){ c.remove(); return; }
      if (c.nodeType !== 1) return;
      if (['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','FORM','INPUT','LINK','META'].includes(c.tagName)){ c.remove(); return; }
      if (!OK_TAGS.has(c.tagName)){ walk(c); c.replaceWith(...c.childNodes); return; }
      [...c.attributes].forEach(a => {
        const k = a.name.toLowerCase();
        const keep = (k === 'href' && c.tagName === 'A') || (['src','alt','poster','width','height'].includes(k) && ['IMG','VIDEO'].includes(c.tagName)) || (c.tagName === 'VIDEO' && ['controls','playsinline','preload','muted'].includes(k)) || (k === 'data-photo') || (k === 'class' && /^(ql-|dc-)/.test(a.value)) || (k === 'target');
        if (!keep) c.removeAttribute(a.name);
      });
      if (c.tagName === 'A'){ const h = safeHref(c.getAttribute('href')); if (h) { c.setAttribute('href', h); if (/^https?:/i.test(h)) { c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); } } else c.removeAttribute('href'); }
      if (['IMG','VIDEO'].includes(c.tagName)){ const s = c.getAttribute('src') || ''; if (!/^(https:\/\/|blob:|data:image\/)/i.test(s)) c.removeAttribute('src'); const po = c.getAttribute('poster'); if (po && !/^https:\/\//i.test(po)) c.removeAttribute('poster'); }
      if (c.tagName === 'VIDEO'){ c.setAttribute('controls', ''); c.setAttribute('playsinline', ''); c.setAttribute('preload', 'metadata'); }
      walk(c);
    });
  })(root);
  return root.innerHTML;
}

/* resolve inline media in a post: data-photo="<id>" -> current URLs (so a replaced file still shows) */
function resolveMedia(root, photos){
  const byId = new Map((photos || []).map(p => [p.id, p]));
  $$('[data-photo]', root).forEach(el => {
    const p = byId.get(el.dataset.photo); if (!p) return;
    if (el.tagName === 'VIDEO' && isVid(p)){ el.src = url(p.path_video); if (p.path_display) el.poster = url(p.path_display); }
    else if (el.tagName === 'IMG') el.src = url(p.path_display || p.path_thumb);
  });
}

/* ---- Rides page: "Ride clips" reel (video clips tagged motorcycle) after the rider log ---- */
async function rideClips(){
  const log = document.getElementById('log'); if (!log || !/rides\.html$/.test(location.pathname)) return;
  const photos = await DC.data.photos();
  const clips = photos.filter(p => isVid(p) && (p.tags || []).some(t => /motorcycle|ride/.test(t)));
  if (!clips.length || document.getElementById('rideclips')) return;
  const sec = document.createElement('section'); sec.className = 'sec clips-sec'; sec.id = 'rideclips';
  sec.innerHTML = `<div class="wrap"><div class="sec-h"><p class="kicker mono">Helmet cam · Ride clips</p><h2>Clips from the saddle</h2></div><div class="clips">${clips.map(p => clipCard(p)).join('')}</div></div>`;
  log.after(sec);
  sec.addEventListener('click', e => { const c = e.target.closest('.clip'); if (!c) return; const i = clips.findIndex(p => p.id === c.dataset.id); DC.lightbox(clips, Math.max(0, i), {}); });
}
document.addEventListener('DOMContentLoaded', () => { navdrop(); rideClips().catch(() => {}); });
Object.assign(DC, {clipCard, clean, resolveMedia });
})();
