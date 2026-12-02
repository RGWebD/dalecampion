(async function(){
'use strict';
const {$, $$, data} = DC;
const el = $('[data-albums]');
const list = await DC.albumCards(el, {});
const years = [...new Set(list.map(a => (a.start_date || '').slice(0, 4)).filter(Boolean))].sort().reverse();
const yc = $('[data-years]');
if (years.length > 1){
  yc.innerHTML = '<button class="chip" data-y="" aria-pressed="true">All years</button>' + years.map(y => `<button class="chip" data-y="${y}" aria-pressed="false">${y}</button>`).join('');
  yc.style.marginBottom = '26px';
  yc.onclick = e => { const b = e.target.closest('.chip'); if (!b) return; $$('.chip', yc).forEach(c => c.setAttribute('aria-pressed', String(c === b)));
    $$('.trailhead', el).forEach((t, i) => t.hidden = !!b.dataset.y && !(list[i].start_date || '').startsWith(b.dataset.y)); };
}
})();
