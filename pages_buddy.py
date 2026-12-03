"""Travel Buddy page (buddy.html). Kept in its own file so other builders' pages.py edits don't collide."""
def buddy_page(g):
    I = g['ICONS']
    SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="4.5" fill="currentColor"/><path d="M12 3v3M4.5 7.5l2 2M19.5 7.5l-2 2M2 17h20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
    PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-7.2 7-12a7 7 0 1 0-14 0c0 4.8 7 12 7 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.6" fill="currentColor"/></svg>'
    HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
    COMPASS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="currentColor"/></svg>'
    vibes = ''.join(f'''<button type="button" class="vibe" data-vibe="{k}" aria-pressed="{'true' if k=='romantic' else 'false'}"><span class="vibe-blaze" aria-hidden="true">{ic}</span><b>{n}</b><span class="mono">{s}</span><small>{d}</small></button>''' for k,n,s,ic,d in [
        ('romantic','Romantic','Sweethearts','<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.3-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.7-8 11-8 11z" fill="currentColor"/></svg>','Sunsets, gardens, date-night dinners and slow walks.'),
        ('adventurous','Adventurous','Trailblazers','<svg viewBox="0 0 24 24"><path d="M2 20l7-12 4 6 3-4 6 10z" fill="currentColor"/></svg>','Paddles, springs, trails, wildlife and a cold one after.'),
        ('relaxed','Relaxed','Porch &amp; paddle','<svg viewBox="0 0 24 24"><path d="M4 14h13a3 3 0 0 0 0-6h-1M4 8h12v6a6 6 0 0 1-6 6H8a4 4 0 0 1-4-4z" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>','Coffee, antiques, museums, an easy lunch and ice cream.')])
    return f'''<section class="tb-hero"><div class="topo-bg" aria-hidden="true"></div><div class="wrap tb-hero-in">
<div class="tb-hero-copy">
<p class="kicker mono">Travel Buddy · Home base <span data-tb="coords">29.83° N, 82.60° W</span></p>
<h1><span class="sr">Travel Buddy: fun things to do around High Springs, Florida, and wherever Dale and Mom are headed</span><span class="tb-h1" aria-hidden="true"><span>Let's go</span><em>do something.</em></span></h1>
<p class="lede">Pick a place, pick a mood, and your trail buddy maps out springs, trails, good food and little adventures. Home base is High Springs, Florida, but it works anywhere the road goes.</p>
<form class="tb-where" data-tb="where" role="search" aria-label="Choose an area">
<label for="tb-q" class="tb-where-l mono">Where are we exploring?</label>
<div class="tb-where-row"><input id="tb-q" name="q" type="search" autocomplete="off" placeholder="Type a town, park or address…" enterkeyhint="go"><button class="btn sign" type="submit">Go <span aria-hidden="true">▸</span></button></div>
<div class="tb-where-btns"><button type="button" class="btn ghost sm" data-tb="locate">{PIN} Use where we are now</button><button type="button" class="btn ghost sm" data-tb="home">{HOME} High Springs (home)</button><button type="button" class="tb-bigprint btn ghost sm" data-tb="big" aria-pressed="false"><span aria-hidden="true">A+</span> Bigger print</button></div>
<p class="tb-area mono" aria-live="polite"><span class="dot"></span><span data-tb="areaname">High Springs, FL</span></p>
</form>
<div class="wx" data-tb="wx" aria-live="polite"><p class="mono wx-k">Ranger's weather board</p><div class="wx-days"><span class="mono">Checking the sky…</span></div></div>
</div>
<figure class="mount big tb-guide" role="region" aria-roledescription="carousel" aria-label="Field guide picks near home">
<div class="mount-win"><div class="tb-guide-stack"></div><span class="tb-guide-tag mono" aria-hidden="true">Field guide</span></div>
<figcaption class="mount-label"><span class="hand" data-tb="gname" aria-live="polite">High Springs</span><span class="no" data-tb="gno">No. 01</span></figcaption>
<div class="tb-guide-ctl"><button class="sbtn" data-g="prev" aria-label="Previous pick">◂</button><button class="sbtn" data-g="next" aria-label="Next pick">▸</button></div>
<p class="tb-credit mono" data-tb="gcredit"></p>
</figure>
</div></section>

<nav class="tb-tabs" aria-label="Travel Buddy sections"><div class="wrap tb-tabs-in">
<a href="#plan" class="tb-tab is-hot">{SUN}<span>Plan an adventure</span></a><a href="#explore" class="tb-tab">{I['map']}<span>Explore the map</span></a><a href="#surprise" class="tb-tab">{COMPASS}<span>Surprise us</span></a><a href="#season" class="tb-tab">{I['time']}<span>In season</span></a><a href="#lists" class="tb-tab">{I['stamp']}<span>Our lists</span></a>
</div></nav>

<section class="sec tb-plan" id="plan"><div class="wrap">
<div class="sec-h"><p class="kicker mono">Trip ticket · Plan an adventure</p><h2>Plan an adventure for two</h2><p class="sub">Tell your buddy where and when, pick a vibe, and get a morning, afternoon and evening plan of real places nearby. Swap anything you don't love, then save it to your trip tickets or share it.</p></div>
<div class="plan-board">
<div class="plan-ctl">
<fieldset class="vibes"><legend class="mono">1 · Pick the vibe</legend><div class="vibe-row">{vibes}</div></fieldset>
<fieldset class="plan-opts"><legend class="mono">2 · When and how far</legend>
<div class="opt-grid">
<label class="opt"><span class="mono">Starting</span><input type="date" data-p="date"></label>
<div class="opt"><span class="mono">How long</span><div class="seg" role="group" aria-label="How long"><button type="button" data-len="1" aria-pressed="true">Day trip</button><button type="button" data-len="2" aria-pressed="false">Weekend</button></div></div>
<label class="opt wide"><span class="mono">Stay within <b data-p="rlabel">30 miles</b></span><input type="range" min="5" max="120" step="5" value="30" data-p="radius" aria-describedby="rhint"><small id="rhint">Measured from <span data-tb="areaname2">High Springs, FL</span>.</small></label>
<label class="opt chk"><input type="checkbox" data-p="rainy"><span><b>Rainy-day mode</b><small>Indoor picks: museums, antiques, cafés, shows.</small></span></label>
</div></fieldset>
<button class="btn sign big-go" data-p="go">{COMPASS} Plan our adventure <span aria-hidden="true">▸</span></button>
<p class="mono plan-status" aria-live="polite" data-p="status"></p>
</div>
<div class="ticket" data-p="out" aria-live="polite">
<div class="ticket-empty"><p class="mono">Admit two · Trip ticket</p><h3>Your plan shows up here.</h3><p>Pick a vibe and press <b>Plan our adventure</b>. Every stop is a real place with directions.</p></div>
</div>
</div></div></section>

<section class="sec tb-explore" id="explore"><div class="wrap">
<div class="sec-h row"><div><p class="kicker mono">Topo map · Field guide</p><h2>Things to do around <span data-tb="areashort">High Springs</span></h2><p class="sub">Tap what you're in the mood for. Tap the map to look around somewhere else.</p></div>
<label class="opt slim"><span class="mono">Within <b data-e="rlabel">30 miles</b></span><input type="range" min="5" max="120" step="5" value="30" data-e="radius"></label></div>
<div class="chips blazes moods" role="group" aria-label="What are you in the mood for?" data-e="moods"></div>
<div class="ex-grid">
<div class="ex-map-wrap"><div id="tbmap" class="map tb-map" role="region" aria-label="Map of suggestions"></div><p class="mono small tb-attr">Places: OpenStreetMap contributors (Overpass API), Wikipedia, and our own field notes. Drive times: OSRM. Weather: Open-Meteo. Search: Nominatim.</p></div>
<div class="ex-list-wrap"><p class="mono count" aria-live="polite" data-e="count">Loading the field guide…</p><ol class="cards" data-e="list"></ol><button class="btn ghost sm" data-e="more" hidden>Show more ▾</button></div>
</div>
<div class="nearby" data-e="nearby" hidden></div>
</div></section>

<section class="sec tb-surprise" id="surprise"><div class="wrap surp-in">
<div class="compass" aria-hidden="true"><div class="compass-face"><span>N</span><span>E</span><span>S</span><span>W</span><i class="needle"></i></div></div>
<div><p class="kicker mono">Spin the compass</p><h2>Surprise us.</h2><p class="sub">One button, one day trip from home. Your buddy picks somewhere worth the drive and tells you how long it takes to get there.</p>
<div class="surp-opts"><label class="opt slim"><span class="mono">Up to <b data-s="hlabel">1.5 hours</b> away</span><input type="range" min="0.5" max="3" step="0.5" value="1.5" data-s="hours"></label></div>
<button class="btn sign big-go" data-s="spin">{COMPASS} Spin the compass</button>
<div class="surp-out" data-s="out" aria-live="polite"></div></div>
</div></section>

<section class="sec tb-season" id="season"><div class="wrap"><div class="sec-h"><p class="kicker mono">Almanac</p><h2 data-season="title">In season right now</h2><p class="sub" data-season="sub"></p></div><ol class="cards row" data-season="list"></ol></div></section>

<section class="sec tb-lists" id="lists"><div class="wrap">
<div class="sec-h row"><div><p class="kicker mono">Shared field journal</p><h2>Our lists</h2><p class="sub">One shared list for the two of you. Add a place from anywhere on this page, check it off when you go, and link it to the album with the photos.</p></div><div class="who" data-l="who"></div></div>
<div class="lists-grid">
<div class="list-card wish"><h3><span aria-hidden="true">☆</span> Someday list</h3><p class="mono small">Places we want to go</p><ol data-l="wish"><li class="empty">Nothing yet. Tap ☆ Someday on any place.</li></ol></div>
<div class="list-card been"><h3><span aria-hidden="true">✓</span> Been there</h3><p class="mono small">Stamped, dated, with photos</p><ol data-l="been"><li class="empty">Nothing yet. Tap ✓ Been there on any place.</li></ol></div>
<div class="list-card plans"><h3><span aria-hidden="true">🎟</span> Trip tickets</h3><p class="mono small">Saved adventure plans</p><ol data-l="plans"><li class="empty">No saved plans yet.</li></ol></div>
</div>
</div></section>

<section class="cta-band"><div class="cta-word" aria-hidden="true">WHERE TO NEXT</div><div class="wrap cta-in"><p class="kicker mono">Trail buddy says</p><h2>The road's open.</h2><p>Pack the cooler, grab the camera, and bring the photos home to the journal when you're done.</p><a class="btn sign" href="#plan">Plan an adventure ▸</a></div></section>'''
